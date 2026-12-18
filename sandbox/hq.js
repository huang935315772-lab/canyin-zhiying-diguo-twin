/* ================= 总部管理 · 企业级组织运营系统 ================= */
const DEPTS = [
  { id: 'ceo', icon: '👑', name: 'CEO 办公室', lead: '林静姝 · 董事会秘书', hc: 8, budget: 42, used: null, eff: 96,
    kpis: [['待批事项', '6 件'], ['年度战略目标', '达成 78%'], ['董事会决议', '12 项'], ['重点督办', '4 项']],
    mods: [{ t: 'CEO 经营总览', sp: 'ceohub' }, { t: '战略目标追踪', rows: [['全国门店目标 100 家', '全国 68 家 · 68%', 'mid'], ['本年营收目标 ¥3 亿', '本年账目暂无', 'mid'], ['六城分布', '暂缺', ''], ['数字化覆盖率', '92%', '']] }, { t: '决议与督办', rows: [['新总部大楼购置', '法务审核中', 'mid'], ['华东大区组织调整', '已通过 · 执行中', ''], ['年度预算 V2 修订', '待董事会表决', 'mid']] }],
    appr: [['华东大区 Q3 预算追加 ¥120 万', '财务管理中心'], ['新总部大楼购置合同终稿', '法务合规中心']],
    proj: [['集团五年战略规划', 62], ['组织架构升级（13 中心）', 85]] },
  { id: 'ops', icon: '🎯', name: '运营管理中心', lead: '王建国 · 运营总监', hc: 46, budget: 182, used: null, eff: 92,
    kpis: [['全国直营门店', '68 家'], ['有档案门店平均健康度', '88.6 分'], ['本月巡店完成（全国）', '61 / 68 家'], ['异常门店', '3 家']],
    mods: [{ t: '门店巡检', sp: 'diag' }, { t: '区域运营', rows: [['华南大区（广州/深圳）', '广州 8 家 · 深圳 1 家', ''], ['华东大区（上海/杭州）', '上海 2 家 · 杭州 1 家', ''], ['华北大区（北京）', '北京 2 家', ''], ['华西大区（成都）', '成都 0 家', ''], ['城市未分配', '暂缺', ''], ['区域经理绩效（月）', '华南 A · 华东 B+ · 华北 B', '']] }, { t: '营业标准与评级', rows: [['门店评级 S 级', '9 家', ''], ['门店评级 A 级', '31 家', ''], ['门店评级 C 级（整改中）', '3 家', 'warn'], ['出餐标准时长', '≤ 12 分钟 · 达标率 94%', '']] }, { t: '菜品研发', sp: 'dishes' }],
    appr: [['行无疆·北京1店关停调整方案', '区域运营'], ['行无疆·天河城店营业时间延长申请', '门店']],
    proj: [['门店标准化手册 V3', 74], ['店长轮训计划', 48]] },
  { id: 'scm', icon: '🚚', name: '供应链中心', lead: '赵天宇 · 供应链总监', hc: 28, budget: 264, used: null, eff: 88,
    kpis: [['合作供应商', '26 家'], ['采购成本指数', '101.2'], ['冷链准时率', '98.2%'], ['库存周转', '9.6 天']],
    mods: [{ t: '中央厨房', sp: 'kitchen' }, { t: '采购舞弊监控', sp: 'fraud' }, { t: '供应商管理', sp: 'scmops' }, { t: '仓储与冷链', rows: [['中央仓库存健康', '青菜告急 · 已自动补货', 'mid'], ['冷链在途', '7 车 · 温度异常 0', ''], ['配送路线优化', '本周节省 412 公里', '']] }],
    appr: [['PO-2026-0841 肉类采购 ¥28,600', '采购部'], ['新供应商「粤西禽业」准入', '品控部']],
    proj: [['华东区域仓选址', 35], ['批次追溯系统上线', 67]] },
  { id: 'mkt', icon: '📣', name: '品牌营销中心', lead: '孙悦 · 品牌总监', hc: 22, budget: 220, used: null, eff: 90,
    kpis: [['会员总数', '暂缺'], ['本月营销 ROI', '暂缺'], ['品牌舆情', '暂缺'], ['活动进行中', '暂缺']],
    mods: [{ t: '营销实验（A/B）', sp: 'abtest' }, { t: '品牌与舆情', rows: [['品牌视觉规范 V4', '执行率 96%', ''], ['社交媒体粉丝', '抖音 42 万 · 小红书 18 万', ''], ['舆情预警', '1 条待处理（差评发酵）', 'warn'], ['竞品情报', '粤陈记新开旗舰店', 'mid']] }, { t: '会员运营', sp: 'member', rows: [['外卖回头指数', '41（开局数，还没实测）', ''], ['储值余额', '¥386 万', ''], ['流失预警会员', '2,140 人', 'mid']] }],
    appr: [['国庆全国活动预算 ¥86,000', '市场部'], ['新品上市推广方案', '产品部']],
    proj: [['品牌升级 V4 视觉', 58], ['会员分层运营体系', 71]] },
  { id: 'fin', icon: '💰', name: '财务管理中心', lead: '郑会计 · 财务总监', hc: 14, budget: 86, used: null, eff: 95,
    kpis: [['现金余额', '¥12,665,700'], ['本月净利润率', '9.8%'], ['应付账款', '¥412 万'], ['贷款余额', '¥180 万']],
    mods: [{ t: '三级财务核算', rows: [['总部汇总', '费用率 11.2% · 预算内', ''], ['华南大区', '利润率 11.4%', ''], ['华东大区', '利润率 9.6%', ''], ['门店逐店', '单店盈亏全覆盖 · 可追溯至交易', '']] }, { t: '三大报表与资金', rows: [['利润表（本月）', '实时值见「月度 / 年度经营总表」', ''], ['资产负债表', '—', ''], ['现金流量表', '实时值见「月度 / 年度经营总表」', ''], ['银行贷款', '经营贷 ¥180 万 · 利率 3.85%', 'mid']] }, { t: '供应商付款审核', sp: 'finpay' }, { t: '月度 / 年度经营总表', sp: 'finreport' }, { t: '税务筹划与申报', sp: 'tax' }, { t: '薪酬与五险一金核发', sp: 'payroll' }, { t: '银行与融资', sp: 'bankfin' }, { t: '企业信用', sp: 'credit' }, { t: '企业估值', sp: 'valuation' }],
    appr: [['市场部 Q3 投放报销 ¥42,300', '品牌营销中心'], ['拓展部装修款拨付 ¥210,000', '拓展建设中心']],
    proj: [['三级核算系统升级', 44], ['全面预算管理落地', 59]] },
  { id: 'hr', icon: '👥', name: '人力资源中心', lead: '林小梅 · HR 总监', hc: 11, budget: 64, used: null, eff: 89,
    kpis: [['全公司员工', '515 人'], ['月度流失率', '2.1%'], ['编制满足率', '94%'], ['储备店长', '9 人']],
    mods: [{ t: '人力资源预测系统', sp: 'forecast' }, { t: '五险一金与企业年金', sp: 'benefits' }, { t: '招聘与编制', sp: 'hrcontract' }, { t: '绩效与梯队', rows: [['绩效优秀率', '31%', ''], ['店长继任梯队', '9 人储备 · 覆盖率 82%', ''], ['培训完成率', '91%', '']] }],
    appr: [['华东大区区域经理任命', '运营管理中心'], ['秋季校招计划（30 人）', '招聘部']],
    proj: [['人才梯队与继任计划', 53], ['岗位技能认证体系', 66]] },
  { id: 'it', icon: '💻', name: '信息技术中心', lead: '陈工 · 技术总监', hc: 9, budget: 118, used: null, eff: 87,
    kpis: [['门店系统巡检', '见运维卡'], ['隐患整改', '逐店销项'], ['备份恢复演练', '一季一次'], ['离职账号回收', '清查办结']],
    mods: [{ t: '门店系统运维', sp: 'monitor' }, { t: '系统与资产', rows: [['核心业务系统', '收银/供应链/会员', ''], ['门店设备', '收银机/打印机/店里网络', ''], ['数据备份', '恢复演练在运维卡里办', 'mid'], ['离职账号', '清查回收在运维卡里办', 'mid']] }],
    appr: [['门店收银系统 v24 推送', '产品部'], ['新服务器采购 ¥36,000', '运维部']],
    proj: [['数据中台建设', 41], ['灾备演练（季度）', 80]] },
  { id: 'exp', icon: '🏗', name: '拓展建设中心', lead: '刘志强 · 拓展总监', hc: 12, budget: 310, used: null, eff: 90,
    kpis: [['在建门店', '4 家'], ['候选铺位库', '86 个'], ['本年已开业', '11 家'], ['平均回本周期', '14.2 个月']],
    mods: [{ t: '选址评估与工程督办', sp: 'expops' }, { t: '选址与商圈', rows: [['行无疆·科学城·万达广场店', '评分 91 · 已立项', ''], ['行无疆·番禺·大学城北亭店', '评分 86 · 待立项会', 'mid'], ['候选地址库', '86 个 · 本周新增 5', ''], ['租赁合同到期', '2 家门店 2026 年到期', 'warn']] }, { t: '工程建设', rows: [['行无疆·杭州湖滨店装修', '82% · 预计 6 天完工', ''], ['行无疆·成都太古里店', '图纸审核中', 'mid'], ['工程质量验收', '本月 2 家通过', ''], ['装修费用审核', '平均节约 6.3%', '']] }],
    appr: [['行无疆·科学城店租赁合同签署', '法务合规中心'], ['行无疆·杭州店装修尾款 ¥96,000', '工程部']],
    proj: [['2027 拓展规划（+40 店）', 47], ['门店翻新标准 V2', 63]] },
  { id: 'qa', icon: '🛡', name: '质量安全中心', lead: '周敏 · 品控总监', hc: 10, budget: 58, used: null, eff: 93,
    kpis: [['有档案门店质量均分', '91.2 分'], ['本月巡检（全国）', '64 / 68 家'], ['食品安全事件', '0 起'], ['整改关闭率', '96%']],
    mods: [{ t: '独立否决权 · 重大隐患处置', sp: 'veto' }, { t: '加盟店巡店', sp: 'franchiseInspect' }, { t: '质量巡检与追溯', rows: [['食品留样合规率', '99.2%', ''], ['冷藏温度监控', '全国 68 店在线 · 异常 1 次已处理', ''], ['批次追溯覆盖', '100%（供应商→门店）', ''], ['员工健康证', '3 人待续期', 'warn']] }, { t: '投诉与抽检', rows: [['食品投诉（本月）', '5 起 · 已闭环 4', 'mid'], ['产品质量抽检', '合格率 98.6%', '']] }],
    appr: [['行无疆·北京1店整改复查结论', '巡检组'], ['新供应商准入品控意见', '供应链中心']],
    proj: [['食安追溯二期', 72], ['明厨亮灶全覆盖', 55]] },
  { id: 'law', icon: '⚖️', name: '法务合规中心', lead: '吴律师 · 法务总监', hc: 6, budget: 48, used: null, eff: 94,
    kpis: [['合同在管', '312 份'], ['证照有效', '暂缺'], ['诉讼仲裁', '2 起进行中'], ['到期提醒', '5 份 / 30 天']],
    mods: [{ t: '合同审查与证照合规', sp: 'lawreview' }, { t: '特许合同与备案', sp: 'franchiseLegal' }, { t: '合同与证照', rows: [['门店证照台账', '食品经营许可/消防/健康证/年报逐店可查', ''], ['证照续办', '临期与逾期在证照台账里办', 'mid'], ['商标续展', '「行无疆」商标到期日在台账里', 'mid'], ['供应商合同审核', '本月 9 份', '']] }, { t: '法律事务', rows: [['劳动争议', '1 起调解中', 'mid'], ['诉讼仲裁', '租赁纠纷 1 · 商标异议 1', 'mid'], ['监管政策跟踪', '新《食品安全法》细则解读中', '']] }],
    appr: [['行无疆·科学城店租赁合同终稿', '拓展建设中心'], ['外包保洁服务协议', '行政部']],
    proj: [['合同电子化归档', 69], ['合规培训全员覆盖', 51]] },
  { id: 'aud', icon: '🔍', name: '审计风控中心', lead: '郑丽娟 · 审计总监（独立汇报董事会）', hc: 7, budget: 52, used: null, eff: 95,
    kpis: [['在审专项', '见审计卡'], ['待整改问题', '逐项销项'], ['待核查举报', '见举报箱'], ['内控评价', '逐中心打分']],
    mods: [{ t: '专项审计与风控核查', sp: 'audcheck' }, { t: '专项审计', rows: [['采购专项审计', '在审计卡里立项翻账', 'mid'], ['门店经营审计', '逐店对现金日结', ''], ['库存盘点审计', '进仓盘实数对账面', ''], ['工程结算审计', '翻工程与装修结算', 'mid']] }, { t: '风险监控', rows: [['举报箱', '半夜大额支出、关联往来、拆单在审计卡里核查', 'warn'], ['问题清单', '拖过两周升级督办', 'warn'], ['内控评价', '分低的中心办事先慢一截', ''], ['舞弊线索', '在下方内控里立案深挖', 'mid']] }],
    appr: [['采购审计报告发布', '审计部'], ['门店审计问题整改延期申请', '运营管理中心']],
    proj: [['内控评价体系', 57], ['风控数据看板', 45]] },
  { id: 'str', icon: '📊', name: '战略数据中心', lead: '数据总监 · 沈亦舟', hc: 12, budget: 96, used: null, eff: 91,
    kpis: [['年度目标达成', '78%'], ['市场份额（广州）', '6.8%'], ['数据仓库', '覆盖 14 域'], ['决策报告', '本月 9 份']],
    mods: [{ t: '经营情景模拟', sp: 'sim' }, { t: '并购与转让市场', sp: 'acquire' }, { t: '加盟事业', sp: 'franchise' }, { t: '集团的品牌', sp: 'brands' }, { t: '市场与预测', rows: [['全国餐饮市场', '规模 +5.4% · 快餐品类 +7.1%', ''], ['扩张预测', '按当前速度 2027 年达 96 家', ''], ['企业估值', '¥4.2 亿 · +18%', ''], ['竞品份额变化', '粤陈记 +0.4pt 需关注', 'mid']] }],
    appr: [['Q4 经营决策报告发布', '数据部'], ['新城市进入评估（武汉）', '战略部']],
    proj: [['经营数据仓库二期', 64], ['管理驾驶舱升级', 77]] },
  { id: 'cs', icon: '🎧', name: '客户服务中心', lead: '客服总监 · 何晓彤', hc: 18, budget: 72, used: null, eff: 88,
    kpis: [['待处理客诉', '见客服卡'], ['重大客诉', '逐单盯着'], ['近30天投诉办结', '看投诉账'], ['高价值会员待回访', '金卡黑金']],
    mods: [{ t: '客诉工单队列', sp: 'tickets' }, { t: '服务质量', rows: [['门店服务分', '电话回访抽检在客服卡里办', ''], ['高价值会员挽回', '金卡黑金待回访在客服卡里派', 'mid'], ['赔偿与补券', '近30天花了多少看客服卡', '']] }],
    appr: [['重大客诉赔偿 ¥2,000', '客服部'], ['会员回访外包方案', '运营部']],
    proj: [['智能客服系统', 38], ['满意度调研体系', 70]] },
  { id: 'dlv', icon: '🚚', name: '配送管理中心', lead: '周建军 · 配送总监', hc: 16, budget: 96, used: null, eff: 89,
    kpis: [['今日配送', '—'], ['准时率', '—'], ['在途订单', '—'], ['外卖回头指数', '—']],
    mods: [{ t: '实时配送地图', sp: 'dlvmap' }, { t: '订单调度', sp: 'dlvorders' }, { t: '运力管理', sp: 'dlvcapacity' }, { t: '配送区域', sp: 'dlvzones' }, { t: '配送时效', sp: 'dlvtimeliness' }, { t: '配送费用', sp: 'dlvfees' }, { t: '配送质量', sp: 'dlvquality' }, { t: '服务商管理', sp: 'dlvproviders' }, { t: '数据分析', sp: 'dlvanalysis' }, { t: '平台运营', sp: 'dlvplatform' }],
    appr: [['顺丰同城季度账单核对', '财务部'], ['行无疆·天河城店配送范围扩大申请', '门店']],
    proj: [['骑手排班优化', 42], ['配送范围全市覆盖', 63]] },
];
DEPTS.forEach(d => d.icon = d.id);
let curDept = null;
function deptById(id) { return DEPTS.find(d => d.id === id); }
/* 弹层基础设施（twin.html 共享 helper 块回写，twin 1948–1993 行；
 * sheetTable/sheetCharts 状态仍在 suite.js:47，twin 1946 行；cleanupBody/closeSheet/setTabs/openSheet 也在 suite.js） */
/* dispVal 兜底：expand.js 的真实定义在完整加载时覆盖此处；只加载 hq.js 的单文件测试走恒等回落。 */
if (typeof dispVal !== 'function') var dispVal = function(v) { return v; };
const _assetPromises = {};
function loadCssOnce(href) {
  if (_assetPromises[href]) return _assetPromises[href];
  _assetPromises[href] = new Promise(res => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href;
    l.onload = res; l.onerror = res; document.head.appendChild(l);
  });
  return _assetPromises[href];
}
function loadJsOnce(src) {
  if (_assetPromises[src]) return _assetPromises[src];
  _assetPromises[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  return _assetPromises[src];
}
function ensureECharts() { return typeof echarts !== 'undefined' ? Promise.resolve() : loadJsOnce('vendor/echarts.min.js'); }
function ensureTabulator() {
  if (typeof Tabulator !== 'undefined') return Promise.resolve();
  return Promise.all([loadCssOnce('vendor/tabulator.min.css'), loadJsOnce('vendor/tabulator.min.js')]);
}
function ensureChina() { return window.CHINA ? Promise.resolve() : loadJsOnce('china.js'); }
function mountChart(elOrSel, option, onInit) {
  const el = typeof elOrSel === 'string' ? $(elOrSel) : elOrSel;
  if (!el) return;
  ensureECharts().then(() => {
    if (!(document.body && document.body.contains(el))) return;
    const c = echarts.init(el);
    c.setOption(option);
    sheetCharts.push(c);
    if (onInit) onInit(c);
  }).catch(() => {});
}
let _tableSeq = 0;
function mountTable(sel, config, onReady, onFail) {
  var _LOAD_TIMEOUT_MS = 10000; /* v2.19：config.listName 是这张名单的名字（如「部门名单」），失败占位按名显示；不传保持原句。签名行与行数不动（校验锚点/跳过区写死），listName 也不进 Tabulator 配置。 */
  const el = typeof sel === 'string' ? $(sel) : sel;
  if (!el) return;
  const seq = ++_tableSeq;
  var _done = false;
  var _fail = function () {
    if (_done || seq !== _tableSeq || !(document.body && document.body.contains(el))) return;
    _done = true; clearTimeout(_timer);
    try { delete _assetPromises['vendor/tabulator.min.js']; } catch (e) {}
    delete _assetPromises['vendor/tabulator.min.css'];
    el.innerHTML = '<div style="padding:18px 12px;color:var(--mut);font-size:12.5px;font-weight:700">' + ((config && typeof config.listName === 'string' && config.listName) ? config.listName + '暂时打不开，稍后再进来看' : '名单暂时打不开，稍后再进来看') + '</div>';
    if (onFail) onFail(el, seq);
  };
  var _timer = setTimeout(_fail, _LOAD_TIMEOUT_MS);
  ensureTabulator().then(() => {
    if (_done) return;
    if (seq !== _tableSeq || !(document.body && document.body.contains(el))) return;
    _done = true; clearTimeout(_timer);
    el.innerHTML = '';
    if (sheetTable) { try { sheetTable.destroy(); } catch (e) {} sheetTable = null; }
    var _tabCfg = Object.assign({}, config); delete _tabCfg.listName; sheetTable = new Tabulator(el, _tabCfg);
    if (onReady) onReady(sheetTable, seq);
  }).catch(() => { _fail(); });
}

/* v3.74 数据口径：部门页眉与战略/区域行里的门店数、营收只读同一本账——
 * 全国数读门店总数账，各城数读按城店数，本年营收读财务月账合计；
 * 读不到就不改原字样，不拿开局数冒充现数。界面只写范围（全国/本年/各城）。 */
/* 员工 KPI 现算（v4.18）：此前人力中心流失率/编制满足率/
 * 储备店长是写死静态数，人招了走了也不动。现读名册与
 * 近30天离职流水：流失率=近30天离职/(在职+近30天离职)，
 * 编制满足率=在职/各中心编制合计，储备店长按运营中心
 * 区域经理/运营督导/店长教练岗位现数。没名册回 null 不编。 */
function hrKpiLiveValues(emps, flows, cap, day) {
  if (!Array.isArray(emps) || !emps.length) return null;
  var d0 = (typeof day === 'number' && isFinite(day)) ? day : 214;
  var leavers = (Array.isArray(flows) ? flows : []).filter(function (f) {
    return f && f.kind === '离职' && typeof f.day === 'number' &&
      f.day > d0 - 30 && f.day <= d0;
  }).length;
  var reserve = emps.filter(function (e) {
    return e && /区域经理|运营督导|店长教练/.test(String(e.pos || ''));
  }).length;
  return {
    headcount: emps.length, leavers30: leavers,
    churnPct: leavers / (emps.length + leavers) * 100,
    fillPct: cap > 0 ? Math.round(emps.length / cap * 100) : null,
    reserve: reserve,
  };
}
/* 现金安全天数（v4.18）：按近30天有账日子的日均支出
 * （journalDaily outC 合计/有账天数）算，不再拿月薪打
 * 三五折加房租凑固定开支。无账回 null，调用方回退并标注。 */
function hqDailySpendYuan() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state)
      ? GAME.state : null;
    var jd = st && st.money && st.money.journalDaily;
    if (!jd || typeof jd !== 'object') return null;
    var day = (st.time && typeof st.time.day === 'number')
      ? st.time.day : 214;
    var days = Object.keys(jd).map(Number).filter(function (d) {
      return isFinite(d) && d > day - 30 && d <= day &&
        jd[d] && typeof jd[d].outC === 'number' && jd[d].outC > 0;
    }).sort(function (a, b) { return a - b; });
    if (!days.length) return null;
    var outC = days.reduce(function (n, d) { return n + jd[d].outC; }, 0);
    return { days: days.length,
      dailyYuan: Math.round(outC / days.length / 100) };
  } catch (e) { return null; }
}
function hqCashSafeDays(cash, dailyYuan) {
  if (typeof cash !== 'number' || !isFinite(cash)) return null;
  if (!(typeof dailyYuan === 'number' && dailyYuan > 0)) return null;
  if (cash <= 0) return 0;
  return Math.floor(cash / dailyYuan);
}
/* 贷款分两摊看：loans 台账里的经营贷按各自利率算日息；
 * 开局那笔旧贷不在台账里，利息没记账就明说暂缺，不拿
 * 台账的利率套到旧贷头上。台账读不到，日息整项暂缺。 */
function hqLoanSplit() {
  var total = null, loans = null;
  try {
    if (typeof GAME_LOAN !== 'undefined' && isFinite(GAME_LOAN)) total = GAME_LOAN;
  } catch (e) {}
  try {
    var money = (typeof GAME !== 'undefined' && GAME && GAME.state)
      ? GAME.state.money : null;
    if (total == null && money && isFinite(money.loan)) total = money.loan;
    if (money && Array.isArray(money.loans)) loans = money.loans;
  } catch (e) {}
  if (!loans) {
    return { total: total, known: false, ledgerBal: null,
      dailyInt: null, oldBal: null };
  }
  var ledgerBal = 0, daily = 0, intKnown = true;
  loans.forEach(function (ln) {
    if (!ln || !isFinite(ln.balance) || ln.balance < 0) { intKnown = false; return; }
    ledgerBal += ln.balance;
    var rate = isFinite(ln.rate) ? ln.rate
      : (ln.kind === 'op385' ? 0.0385 : null);
    if (ln.balance > 0 && rate == null) intKnown = false;
    else if (rate != null) daily += ln.balance * rate / 365;
  });
  return { total: total, known: true, ledgerBal: ledgerBal,
    dailyInt: intKnown ? Math.round(daily) : null,
    oldBal: total == null ? null : Math.max(0, total - ledgerBal) };
}
function deptCaliberLive(d) {
  if (!d) return d;
  var total = null, byCity = null;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel) {
    if (typeof GAME.sel.storeCount === 'function') total = GAME.sel.storeCount();
    if (typeof GAME.sel.ourStoreCounts === 'function') byCity = GAME.sel.ourStoreCounts();
  } } catch (e) {}
  if (total == null || !isFinite(total)) { try { total = (typeof GAME_STORES !== 'undefined') ? GAME_STORES : null; } catch (e) {} }
  /* v4.25：门店总数账读不到也不整页放行旧静态数——
   * 下面逐行现算，读不到的那行明说暂缺。 */
  total = (total == null || !isFinite(total)) ? null : Math.round(total);
  var city = function (name) { return (byCity && isFinite(byCity[name])) ? Math.round(byCity[name]) : null; };
  var known = byCity ? Object.keys(byCity).reduce(function (n, c) {
    var v = city(c); return n + (v == null ? 0 : v); }, 0) : 0;
  var yearRevTxt = null, yearRevPct = null;
  try {
    if (typeof finLedgerMonths === 'function') {
      var day = (typeof gDay !== 'undefined' && isFinite(gDay)) ? gDay : 214;
      var ym = (typeof finYmOfDay === 'function') ? finYmOfDay(day) : null;
      var year = ym ? +String(ym).slice(0, 4) : null;
      if (year) {
        var rows = finLedgerMonths(year, ym).filter(function (r) { return r && r.source !== 'empty' && r.revC != null; });
        if (rows.length) {
          var revC = rows.reduce(function (n, r) { return n + (r.revC || 0); }, 0);
          yearRevPct = Math.round(revC / 300000000);
          yearRevTxt = '本年已入账 ¥' + (revC / 10000000000).toFixed(2) + ' 亿 · ' + yearRevPct + '%';
        }
      }
    }
  } catch (e) {}
  /* v4.25 现算读数：待批读审批账、健康/异常读有档案
   * 门店账、巡店/巡检读本月台账（同店只算一家）、
   * 优秀率读名册绩效（S 档 ≥92，与绩效页同口径）。
   * 哪本账没有就回 null，行里明说暂缺，不留旧数。 */
  var _dayNow = (typeof gDay !== 'undefined' && isFinite(gDay)) ? gDay : 214;
  var _ymNow = null;
  try { _ymNow = (typeof finYmOfDay === 'function') ? finYmOfDay(_dayNow) : null; } catch (e) {}
  var _sameMonth = function (day) {
    if (!_ymNow || typeof day !== 'number' || !isFinite(day)) return false;
    try { return finYmOfDay(day) === _ymNow; } catch (e) { return false; }
  };
  var _storeList = function () {
    try {
      var l = (typeof GAME !== 'undefined' && GAME && GAME.state &&
        GAME.state.stores) ? GAME.state.stores.list : null;
      if (Array.isArray(l) && l.length) return l;
    } catch (e) {}
    try {
      if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX;
    } catch (e) {}
    return [];
  };
  var _monthStores = function (recs, kind) {
    if (!Array.isArray(recs)) return null;
    var seen = {}, n = 0;
    recs.forEach(function (r) {
      if (!r || (kind && r.kind !== kind) || !_sameMonth(r.day)) return;
      var k = String(r.storeId);
      if (!seen[k]) { seen[k] = 1; n++; }
    });
    return n;
  };
  var fix = function (label, value) {
    if (label === '待批事项') {
      try {
        if (typeof APPR !== 'undefined' && Array.isArray(APPR)) {
          return APPR.filter(function (a) { return a && a.status === '待审批'; }).length + ' 件';
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '有档案门店平均健康度') {
      var hs = _storeList().filter(function (s) {
        return s && s.status !== '已关店' && typeof s.health === 'number' && isFinite(s.health);
      });
      if (!hs.length) return '暂缺';
      var avg = hs.reduce(function (n, s) { return n + s.health; }, 0) / hs.length;
      return avg.toFixed(1) + ' 分（' + hs.length + ' 家有档案）';
    }
    if (label === '异常门店') {
      var all = _storeList().filter(function (s) { return s && s.status !== '已关店'; });
      if (!all.length) return '暂缺';
      var bad = all.filter(function (s) {
        return s.status === '停业整顿' || s.status === '停业' ||
          (typeof s.health === 'number' && s.health < 80);
      }).length;
      return bad + ' 家（有档案店里）';
    }
    if (label === '本月巡店完成（全国）') {
      if (total == null) return '暂缺';
      var pn = null;
      try {
        if (typeof opsPatrolState === 'function') pn = _monthStores(opsPatrolState(false).records, null);
      } catch (e) {}
      return pn == null ? '暂缺' : Math.min(pn, total) + ' / ' + total + ' 家';
    }
    if (label === '本月巡检（全国）') {
      if (total == null) return '暂缺';
      var qn = null;
      try {
        if (typeof qaState === 'function') qn = _monthStores(qaState(false).inspections, '巡检');
      } catch (e) {}
      return qn == null ? '暂缺' : Math.min(qn, total) + ' / ' + total + ' 家';
    }
    if (label === '有档案门店质量均分') {
      var scores = [];
      try {
        if (typeof qaState === 'function') {
          scores = (qaState(false).inspections || []).filter(function (r) {
            return r && typeof r.score === 'number' && isFinite(r.score);
          }).map(function (r) { return r.score; });
        }
      } catch (e) {}
      if (!scores.length) return '暂缺';
      return (scores.reduce(function (n, x) { return n + x; }, 0) / scores.length).toFixed(1) + ' 分';
    }
    if (label === '绩效优秀率') {
      var emps = [];
      try {
        if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
          emps = EMP.filter(function (e) { return e && typeof e.perf === 'number' && isFinite(e.perf); });
        }
      } catch (e) {}
      if (!emps.length) return '暂缺';
      var exc = emps.filter(function (e) { return e.perf >= 92; }).length;
      return Math.round(exc / emps.length * 100) + '%（' + exc + '/' + emps.length + ' 人）';
    }
    if (label === '培训完成率') return '暂缺';
    if (label === '店长继任梯队') {
      var hv2 = null;
      try {
        hv2 = hrKpiLiveValues((typeof EMP !== 'undefined') ? EMP : null, [], 0, _dayNow);
      } catch (e) {}
      return hv2 ? hv2.reserve + ' 人储备' : '暂缺';
    }
    if (label === '全国直营门店') return total == null ? '暂缺' : total + ' 家';
    if (label === '全国门店目标 100 家') return total == null ? '暂缺' : '全国 ' + total + ' 家 · ' + Math.round(total) + '%';
    if (label === '本年营收目标 ¥3 亿') return yearRevTxt || '本年账目暂无';
    if (label === '华南大区（广州/深圳）') return (city('广州') != null && city('深圳') != null) ? '广州 ' + city('广州') + ' 家 · 深圳 ' + city('深圳') + ' 家' : '暂缺';
    if (label === '华东大区（上海/杭州）') return (city('上海') != null && city('杭州') != null) ? '上海 ' + city('上海') + ' 家 · 杭州 ' + city('杭州') + ' 家' : '暂缺';
    if (label === '华北大区（北京）') return city('北京') != null ? '北京 ' + city('北京') + ' 家' : '暂缺';
    if (label === '华西大区（成都）') return city('成都') != null ? '成都 ' + city('成都') + ' 家' : '暂缺';
    /* v4.33：没分到城市的店不冒充「其他城市」已经开遍了，
     * 全国总数减六城已分配，余下的直说还没分到哪座城。 */
    if (label === '城市未分配' || label === '其他城市') {
      return (byCity && total != null)
        ? Math.max(0, total - known) + ' 家 · 还没分到哪座城' : '暂缺';
    }
    /* v4.26：原行尾「异常 1 次已处理」也是写死的，一并去掉，
     * 只留现算的全国店数，异常次数没账不编。 */
    if (label === '冷藏温度监控') return total == null ? '暂缺' : '全国 ' + total + ' 店在线';
    if (label === '全公司员工') {
      var hqN = 0, storeN = 0;
      try { hqN = (typeof GAME !== 'undefined' && GAME.sel && GAME.sel.totalStaff) ? GAME.sel.totalStaff() : 0; } catch (e) {}
      try {
        var det = (typeof SIM !== 'undefined' && SIM.stores) ? SIM.stores : [];
        det.forEach(function (s) { storeN += (s && s.staff) || 0; });
        var agg = (typeof SIM !== 'undefined' && SIM.aggStores) ? SIM.aggStores() : [];
        agg.forEach(function (s) { storeN += (s && s.staff) || 0; });
      } catch (e) {}
      if (hqN > 0 && storeN > 0) return (hqN + storeN) + ' 人（总部 ' + hqN + ' · 门店 ' + storeN + '）';
      if (hqN > 0) return '总部 ' + hqN + ' 人 · 门店另计';
      return '暂缺';
    }
    if (label === '月度流失率' || label === '编制满足率' ||
        label === '储备店长') {
      var hv = null;
      try {
        var capAll = DEPTS.reduce(function (n, x) {
          return n + (x.hc || 0); }, 0);
        hv = hrKpiLiveValues(
          (typeof EMP !== 'undefined') ? EMP : null,
          (typeof XFLOWS !== 'undefined') ? XFLOWS : [],
          capAll,
          (typeof gDay !== 'undefined') ? gDay : 214);
      } catch (e) {}
      if (!hv) return '暂无记录';
      if (label === '月度流失率') {
        return hv.churnPct.toFixed(1) + '%（近30天离职' +
          hv.leavers30 + '人）';
      }
      if (label === '编制满足率') {
        return hv.fillPct == null ? '暂无记录' : hv.fillPct + '%';
      }
      return hv.reserve + ' 人';
    }
    if (label === '市场份额（广州）') {
      var share = null;
      try { if (typeof cityOurShare === 'function') share = cityOurShare(); } catch (e) {}
      if (share != null && isFinite(share)) { var pct = share * 100; return (pct < 0.1 ? pct.toFixed(3) : pct.toFixed(2)) + '%（今日开门至今）'; }
      return '暂无记录';
    }
    /* v4.22 合理性：市场与预测四行原是写死的假数
     * （估值 ¥4.2 亿 +18%、2027 年达 96 家、市场
     * +5.4%、竞品 +0.4pt），跟真账对不上。估值读
     * 资本市场那本账、门店数读全国总数，没真数的
     * 直说去哪看，不编涨幅。 */
    if (label === '企业估值') {
      var gv = null;
      try { if (typeof capGroupValuationC === 'function') gv = capGroupValuationC(); } catch (e) {}
      if (gv != null && isFinite(gv) && gv > 0) {
        return gv >= 100000000
          ? '¥' + (gv / 10000000000).toFixed(2) + ' 亿 · 按最近利润估的'
          : '¥' + Math.round(gv / 1000000) + ' 万 · 按最近利润估的';
      }
      return '看资本市场那张卡';
    }
    if (label === '扩张预测') return total == null ? '暂缺' : '眼下 ' + total + ' 家 · 新店进度看拓展那摊';
    if (label === '全国餐饮市场') return '行情看城市那张卡';
    if (label === '竞品份额变化') return '看同业盘口';
    /* v4.26 合理性清假数三组（供应链/品牌营销/质量安全）：
     * 原 KPI 与行是写死静态数（供应商 26 家、成本指数 101.2、
     * 冷链准时率 98.2%、营销 ROI 3.8×、舆情正面 87%、活动
     * 6 个、流失预警 2,140 人、留样 99.2%、抽检 98.6% 等），
     * 跟真账对不上、跑多久都不动。有账的现算（供应商名册与
     * 价格指数/到货准时、进行中活动、流失工单、质检问题与
     * 巡检记录），没账的明说暂缺或去哪看，不留旧数。 */
    if (label === '合作供应商') {
      try {
        if (typeof _scmOpsSuppliers === 'function') {
          var sups = _scmOpsSuppliers();
          if (Array.isArray(sups) && sups.length) return sups.length + ' 家';
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '采购成本指数' || label === '冷链准时率') {
      var field = label === '采购成本指数' ? 'priceIdx' : 'onTime';
      try {
        var kit = (typeof _scmOpsKitchen === 'function') ? _scmOpsKitchen() : null;
        var vals = (kit && Array.isArray(kit.suppliers) ? kit.suppliers : [])
          .map(function (s) { return s ? s[field] : null; })
          .filter(function (v) { return typeof v === 'number' && isFinite(v) && v > 0; });
        if (vals.length) {
          var avgV = vals.reduce(function (n, v) { return n + v; }, 0) / vals.length;
          return field === 'priceIdx'
            ? (avgV * 100).toFixed(1) + '（' + vals.length + ' 家均值）'
            : avgV.toFixed(1) + '%（供应商到货）';
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '库存周转') return '暂缺';
    if (label === '中央仓库存健康') return '看仓储与冷链那张卡';
    if (label === '冷链在途') {
      try {
        var kit2 = (typeof _scmOpsKitchen === 'function') ? _scmOpsKitchen() : null;
        var dels = kit2 && kit2.supply && Array.isArray(kit2.supply.deliveries)
          ? kit2.supply.deliveries : null;
        if (dels) return dels.filter(function (x) { return x && x.state === '在途'; }).length + ' 单在途';
      } catch (e) {}
      return '暂缺';
    }
    if (label === '配送路线优化') return '暂缺';
    if (label === '活动进行中') {
      try {
        if (typeof abMktCampaigns === 'function') {
          var camps = abMktCampaigns() || [];
          var act = camps.filter(function (x) {
            return x && x.status === '进行中' &&
              _dayNow >= x.startDay && _dayNow <= x.endDay;
          }).length;
          return act + ' 个';
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '本月营销 ROI') return '看营销实验那张卡';
    if (label === '品牌舆情') return '暂缺';
    if (label === '品牌视觉规范 V4') return '暂缺';
    if (label === '社交媒体粉丝') return '暂缺';
    if (label === '舆情预警') return '暂缺';
    if (label === '竞品情报') return '看同业盘口';
    if (label === '外卖回头指数' || label === '复购率（30 天）') {
      /* 这是外卖差评好评推着走的回头指数，开局就是 41，
       * 不是近 30 天真数出来的复购率，摆出来要标清。 */
      try {
        if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
            typeof GAME.sel.delivRepurchase === 'function') {
          var _rep429 = GAME.sel.delivRepurchase();
          if (typeof _rep429 === 'number' && isFinite(_rep429)) {
            return (Math.round(_rep429 * 10) / 10) +
              '（开局 41 · 不是近30天实测）';
          }
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '流失预警会员') {
      try {
        if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
            typeof GAME.sel.churnCount === 'function') {
          var churn = GAME.sel.churnCount();
          if (typeof churn === 'number' && isFinite(churn)) {
            return Math.round(churn).toLocaleString('zh-CN') + ' 人';
          }
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '食品安全事件' || label === '整改关闭率' ||
        label === '产品质量抽检') {
      var qa = null;
      try { if (typeof qaState === 'function') qa = qaState(false); } catch (e) {}
      if (!qa) return '暂缺';
      var issues = Array.isArray(qa.issues) ? qa.issues : [];
      if (label === '食品安全事件') {
        var recent = issues.filter(function (x) {
          return x && typeof x.openDay === 'number' &&
            x.openDay > _dayNow - 30 && x.openDay <= _dayNow;
        }).length;
        return recent + ' 起（近30天）';
      }
      if (label === '整改关闭率') {
        if (!issues.length) return '暂无整改单';
        var closed = issues.filter(function (x) { return x && x.status === '已关闭'; }).length;
        return Math.round(closed / issues.length * 100) + '%（' + closed + '/' + issues.length + ' 单）';
      }
      var insp = Array.isArray(qa.inspections) ? qa.inspections : [];
      if (!insp.length) return '暂缺';
      var pass = insp.filter(function (x) { return x && x.level === '合格'; }).length;
      return '合格 ' + pass + '/' + insp.length + ' 次';
    }
    if (label === '食品留样合规率') return '暂缺';
    if (label === '批次追溯覆盖') return '暂缺';
    if (label === '员工健康证') return '暂缺';
    if (label === '食品投诉（本月）') return '暂缺';
    /* v4.27 合理性清假数三组（运营管理/拓展建设/法务合规）：
     * 原行是写死静态数（评级 S 9 家/A 31 家/C 3 家、出餐达
     * 标率 94%、区域经理绩效华南 A、在建 4 家、候选 86 个、
     * 本年开业 11 家、回本 14.2 个月、合同 312 份、证照全
     * 部有效、诉讼 2 起、到期提醒 5 份等），跟真账对不上、
     * 跑多久都不动。有账的现算（有档案门店健康度分档、筹
     * 开台账阶段与开业日与租约、合同证照索赔商标台账），
     * 没账的明说暂缺或去哪看，不留旧数。评级分档：S 健康
     * 度≥90、A 80–89、C<80（与异常门店<80 同口径）。 */
    if (label === '门店评级 S 级' || label === '门店评级 A 级' ||
        label === '门店评级 C 级（整改中）') {
      var graded = _storeList().filter(function (s) {
        return s && s.status !== '已关店' &&
          typeof s.health === 'number' && isFinite(s.health);
      });
      if (!graded.length) return '暂缺';
      var band = label.indexOf('S 级') >= 0
        ? graded.filter(function (s) { return s.health >= 90; }).length
        : label.indexOf('A 级') >= 0
          ? graded.filter(function (s) {
              return s.health >= 80 && s.health < 90; }).length
          : graded.filter(function (s) { return s.health < 80; }).length;
      return band + ' 家（有档案店里）';
    }
    if (label === '区域经理绩效（月）') return '暂缺';
    if (label === '出餐标准时长') return '≤ 12 分钟 · 达标率暂缺';
    if (label === '在建门店' || label === '候选铺位库' ||
        label === '本年已开业' || label === '候选地址库' ||
        label === '租赁合同到期') {
      var projs = null;
      try {
        if (typeof expPrepState === 'function') {
          var pst = expPrepState(false);
          if (pst && Array.isArray(pst.projects)) projs = pst.projects;
        }
      } catch (e) {}
      if (!projs) return '暂缺';
      if (label === '在建门店') {
        return projs.filter(function (p) {
          return p && p.stage === '装修工程'; }).length + ' 家（筹开台账）';
      }
      if (label === '候选铺位库' || label === '候选地址库') {
        return projs.filter(function (p) {
          return p && p.stage === '选址评估'; }).length + ' 个（筹开台账）';
      }
      if (label === '本年已开业') {
        var yr = _ymNow ? +String(_ymNow).slice(0, 4) : null;
        if (!yr) return '暂缺';
        return projs.filter(function (p) {
          if (!p || typeof p.openDay !== 'number') return false;
          try { return +String(finYmOfDay(p.openDay)).slice(0, 4) === yr; }
          catch (e) { return false; }
        }).length + ' 家（筹开台账）';
      }
      return '近一年内到期 ' + projs.filter(function (p) {
        return p && p.lease && typeof p.lease.endDay === 'number' &&
          p.lease.endDay >= _dayNow && p.lease.endDay <= _dayNow + 365;
      }).length + ' 家（筹开台账）';
    }
    if (label === '平均回本周期') return '暂缺';
    if (label === '行无疆·科学城·万达广场店' ||
        label === '行无疆·番禺·大学城北亭店') return '看选址评估那张卡';
    if (label === '行无疆·杭州湖滨店装修' ||
        label === '行无疆·成都太古里店') return '看工程建设那摊';
    if (label === '工程质量验收') return '暂缺';
    if (label === '装修费用审核') return '暂缺';
    if (label === '合同在管' || label === '证照有效' ||
        label === '诉讼仲裁' || label === '到期提醒' ||
        label === '门店证照台账' || label === '证照续办' ||
        label === '商标续展' || label === '供应商合同审核') {
      var law = null;
      try { if (typeof lawState === 'function') law = lawState(false); }
      catch (e) {}
      if (!law) return '暂缺';
      var contracts = Array.isArray(law.contracts) ? law.contracts : [];
      var licenses = Array.isArray(law.licenses) ? law.licenses : [];
      var due30 = function (x, dayField) {
        return x && typeof x[dayField] === 'number' &&
          x[dayField] >= _dayNow && x[dayField] <= _dayNow + 30;
      };
      if (label === '合同在管') {
        return contracts.filter(function (c) {
          return c && c.status !== '已终止'; }).length + ' 份';
      }
      if (label === '证照有效') {
        if (!licenses.length) return '暂缺';
        var valid = licenses.filter(function (l) {
          return l && l.status === '有效'; }).length;
        var expired = licenses.filter(function (l) {
          return l && l.status === '已过期'; }).length;
        var licStores = {};
        licenses.forEach(function (l) {
          if (l && l.storeId != null) licStores[String(l.storeId)] = 1;
        });
        var licN = Object.keys(licStores).length;
        var licScope = licN
          ? '（' + licN + ' 家有档案' +
            (total != null && total > licN
              ? ' · 其余 ' + (total - licN) + ' 家暂缺' : '') + '）'
          : '（其余门店暂缺）';
        return valid + '/' + licenses.length + ' 张 · 过期 ' +
          expired + ' 张' + licScope;
      }
      if (label === '诉讼仲裁') {
        var arb = (Array.isArray(law.claims) ? law.claims : [])
          .filter(function (c) { return c && c.status === '仲裁中'; }).length;
        var suit = (law.ip && Array.isArray(law.ip.cases) ? law.ip.cases : [])
          .filter(function (c) { return c && c.status === '诉讼中'; }).length;
        return (arb + suit) + ' 起进行中（仲裁 ' + arb + ' · 诉讼 ' + suit + '）';
      }
      if (label === '到期提醒') {
        var nDue = contracts.filter(function (c) {
          return c && c.status === '履约中' && due30(c, 'endDay'); }).length +
          licenses.filter(function (l) {
            return l && l.status === '有效' && due30(l, 'expiryDay'); }).length;
        return nDue + ' 份 / 30 天';
      }
      if (label === '门店证照台账') {
        if (!licenses.length) return '暂缺';
        var licStores2 = {};
        licenses.forEach(function (l) {
          if (l && l.storeId != null) licStores2[String(l.storeId)] = 1;
        });
        var licN2 = Object.keys(licStores2).length;
        return licenses.length + ' 张证照在册' + (licN2
          ? '（' + licN2 + ' 家有档案' +
            (total != null && total > licN2
              ? ' · 其余 ' + (total - licN2) + ' 家暂缺' : '') + '）'
          : '（其余门店暂缺）');
      }
      if (label === '证照续办') {
        var licDue = licenses.filter(function (l) {
          return l && l.status === '有效' && due30(l, 'expiryDay'); }).length;
        var licExp = licenses.filter(function (l) {
          return l && l.status === '已过期'; }).length;
        return '30天内到期 ' + licDue + ' 张 · 已过期 ' + licExp + ' 张';
      }
      if (label === '商标续展') {
        var tm = law.ip && law.ip.trademark;
        if (!tm || typeof tm.expiryDay !== 'number') return '暂缺';
        var left = tm.expiryDay - _dayNow;
        return left >= 0
          ? '「' + (tm.name || '行无疆') + '」还有 ' + left + ' 天到期'
          : '「' + (tm.name || '行无疆') + '」已过期 ' + (-left) + ' 天';
      }
      return '履约中 ' + contracts.filter(function (c) {
        return c && c.type === 'supplier' && c.status === '履约中';
      }).length + ' 份';
    }
    if (label === '劳动争议') return '暂缺';
    if (label === '监管政策跟踪') return '暂缺';
    /* v4.28 合理性清假数三组（CEO 办公室/战略数据/财务管理）：
     * 原 KPI 与行是写死静态数（战略达成 78%、决议 12 项、
     * 督办 4 项、新一线 11/15 城、数字化 92%、数据仓库
     * 14 域、决策报告本月 9 份、净利率 9.8%、应付 ¥412
     * 万、费用率 11.2%、分区利润率 11.4%/9.6% 等），跟真
     * 账对不上、跑多久都不动。有账的现算（门店数与本年
     * 营收账、督办任务账、按城门店账、现金贷款与本月账
     * 目），没账的明说暂缺或去哪看，不留旧数。战略进度
     * 不编综合百分比，门店与营收两条分开报。 */
    if (label === '年度战略目标' || label === '年度目标达成') {
      if (total == null && yearRevPct == null) return '暂缺';
      return '门店 ' + (total == null ? '暂缺' : total + '/100 家') +
        ' · 营收' + (yearRevPct == null ? '暂缺' : '进度 ' + yearRevPct + '%');
    }
    if (label === '董事会决议') return '暂缺';
    if (label === '重点督办') {
      try {
        if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) {
          return XTASK.filter(function (t) {
            return t && t.pr < 100; }).length + ' 项未办完';
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '六城分布' || label === '新一线城市全覆盖') {
      if (!byCity || total == null) return '暂缺';
      var six = ['广州', '深圳', '成都', '上海', '北京', '杭州'];
      var parts = six.map(function (c) {
        return isFinite(byCity[c]) ? c + ' ' + Math.round(byCity[c]) : null;
      });
      if (parts.indexOf(null) >= 0) return '暂缺';
      return parts.join(' · ') + ' · 未分配 ' +
        Math.max(0, total - known) + ' 家';
    }
    if (label === '数字化覆盖率') return '暂缺';
    if (label === '新总部大楼购置' || label === '华东大区组织调整' ||
        label === '年度预算 V2 修订') return '暂无记录';
    if (label === '数据仓库') return '暂缺';
    if (label === '决策报告') return '暂缺';
    if (label === '现金余额' || label === '贷款余额' ||
        label === '银行贷款') {
      var _fmt428 = (typeof fmt === 'function') ? fmt
        : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
      try {
        if (label === '现金余额' && typeof GAME_CASH !== 'undefined' &&
            isFinite(GAME_CASH)) return _fmt428(GAME_CASH);
        if (label !== '现金余额' && typeof GAME_LOAN !== 'undefined' &&
            isFinite(GAME_LOAN)) {
          if (label !== '银行贷款') return _fmt428(GAME_LOAN);
          var _ls = hqLoanSplit();
          if (!_ls.known || _ls.dailyInt == null) {
            return '贷款余额 ' + _fmt428(GAME_LOAN) + ' · 日息暂缺';
          }
          return '贷款余额 ' + _fmt428(GAME_LOAN) + ' · 台账内 ' +
            _fmt428(_ls.ledgerBal) + '（日息 ' + _fmt428(_ls.dailyInt) +
            '）' + (_ls.oldBal > 0
              ? ' · 旧贷 ' + _fmt428(_ls.oldBal) + '利息暂缺' : '');
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '本月净利润率' || label === '总部汇总') {
      try {
        if (typeof finLedgerMonths === 'function' && _ymNow) {
          var frows = finLedgerMonths(+String(_ymNow).slice(0, 4), _ymNow);
          var cur428 = null;
          frows.forEach(function (r) { if (r && r.isCur) cur428 = r; });
          if (cur428 && cur428.netC != null && cur428.revC > 0) {
            return label === '本月净利润率'
              ? cur428.rate + '%' +
                (cur428.source === 'estimate' ? '（估算）' : '')
              : '本月费用率 ' + (100 - cur428.rate).toFixed(1) + '% · 营收 ' +
                ((typeof fmt === 'function') ? fmt(cur428.revC / 100)
                  : '¥' + Math.round(cur428.revC / 100).toLocaleString('zh-CN'));
          }
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '应付账款' || label === '资产负债表') {
      try {
        var dr428 = (typeof finDebtRatio === 'function')
          ? finDebtRatio() : null;
        if (dr428) {
          if (label === '资产负债表') {
            return '资产负债率 ' + dr428.pct + '%';
          }
          if (dr428.apC != null) {
            var _fmtAp = (typeof fmt === 'function') ? fmt
              : function (n) {
                  return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
            return _fmtAp(dr428.apC / 100);
          }
        }
      } catch (e) {}
      return '暂缺';
    }
    if (label === '华南大区' || label === '华东大区') return '暂缺';
    if (label === '门店逐店') return '看月度 / 年度经营总表';
    return value;
  };
  (d.kpis || []).forEach(function (k) { if (k) k[1] = fix(k[0], k[1]); });
  (d.mods || []).forEach(function (m) { ((m && m.rows) || []).forEach(function (r) { if (r) r[1] = fix(r[0], r[1]); }); });
  return d;
}
/* ================= 总部向参考图靠（v3.11） =================
 * 高层整层鸟瞰那张图的样子：右侧一列部门与人员、底部一
 * 条总部数据、指挥大屏盯着各家门店。3D 楼面本身（整面
 * 玻璃幕墙、窗外楼群、木格栅、休息沙发、员工走动）在总
 * 部装修里；这里补的是总览页与大屏浮卡共用的只读读数：
 * 在岗与编制、办事效率、月预算、覆盖门店、办公加成都读
 * 当下的真账，不照抄图上数字，不写任何状态，装修的经营
 * 口径一分不动。 */
function _hqRefNum(v, dflt) {
  return (typeof v === 'number' && isFinite(v)) ? v : (dflt || 0);
}
function _hqRefEsc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
/* 总部当下读数（只读）：总部装修的运营汇总接得上就用它，
 * 接不上就按各中心编制与门店账现算，哪本账没有就回 0。 */
/* v4.29 合理性：总部非人力月预算照月营收比例现算（约占
 * 营收 9%），不再是各中心写死数合计 1708 万（占月营收
 * 95%）。v4.33 标清口径：这笔只是非人力额度，本中心月
 * 薪与社保公积金另计、同屏摆出来，不再拿一笔小预算跟
 * 一笔大薪资对着看还不说明。月营收读全国门店数 × 有档
 * 案店日均营收 × 30；读不到营收时按权重十分之一兜底
 * （合计约 171 万），不冒充真账。DEPTS.budget 只作分配
 * 权重，DEPTS.used 没有部门级流水、恒为暂缺（null），
 * 审计与跨部门提醒不许拿它生成问题。预算已用明说暂缺，
 * 只摆本月已过进度，不编消耗率。 */
function _hqMonthlyRevWan() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null;
    if (!st || !st.stores) return null;
    var total = Math.max(0, Math.floor(_hqRefNum(st.stores.total, 0)));
    var list = Array.isArray(st.stores.list) ? st.stores.list : [];
    var revs = list.map(function (s) {
      var r = _hqRefNum(s && s.lastDay && s.lastDay.revenue, 0) ||
        _hqRefNum(s && s.revenue, 0);
      return r > 0 && r < 1000000 ? r : 0;
    }).filter(function (r) { return r > 0; });
    if (total > 0 && revs.length) {
      var avg = revs.reduce(function (n, r) { return n + r; }, 0) / revs.length;
      return total * avg * 30 / 10000;
    }
  } catch (e) {}
  return null;
}
function deptBudgetLiveWan(d) {
  var weights = DEPTS.reduce(function (n, x) {
    return n + Math.max(0, _hqRefNum(x && x.budget, 0)); }, 0) || 1;
  var revWan = _hqMonthlyRevWan();
  var totalWan = revWan != null ? revWan * 0.09 : weights / 10;
  return Math.max(1, Math.round(totalWan *
    Math.max(0, _hqRefNum(d && d.budget, 0)) / weights));
}
/* 本中心人力一摊：月薪读名册，社保公积金（公司缴纳）
 * 逐人照薪酬核发同口径算。名册读不到就回 null，摆的
 * 地方明说暂缺，不拿编制乘平均数冒充名册。 */
function deptLaborWan(d) {
  if (!d || !d.id) return null;
  var roster = null;
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP)) roster = EMP;
  } catch (e) {}
  if (!roster) {
    try {
      var list = (typeof GAME !== 'undefined' && GAME && GAME.state &&
        GAME.state.employees) ? GAME.state.employees.list : null;
      if (Array.isArray(list)) roster = list;
    } catch (e) {}
  }
  if (!roster) return null;
  var emps = roster.filter(function (e) {
    return e && e.dept === d.id && isFinite(e.salary) && e.salary > 0 &&
      e.status !== '离职' && e.status !== '已离职';
  });
  if (!emps.length) return null;
  var salaryYuan = 0, socialYuan = 0;
  emps.forEach(function (e) {
    salaryYuan += e.salary;
    var corp = null;
    try {
      if (typeof SIM !== 'undefined' && SIM &&
          typeof SIM.calcEmpBenefits === 'function') {
        var b = SIM.calcEmpBenefits(e);
        if (b && isFinite(b.corpExtra)) corp = b.corpExtra;
      }
    } catch (err) {}
    if (corp == null) {
      /* 薪酬核发不在场时照同一套费率与基数上下限估：
       * 五险公司部分 22.85% + 公积金 8% + 年金 2%。 */
      var base = Math.max(5500, Math.min(28000, e.salary));
      corp = Math.round(base * 0.3285);
    }
    socialYuan += corp;
  });
  return { people: emps.length,
    salaryWan: Math.round(salaryYuan / 1000) / 10,
    socialWan: Math.round(socialYuan / 1000) / 10,
    laborWan: Math.round((salaryYuan + socialYuan) / 1000) / 10 };
}
function deptLaborTxt(d) {
  var l = deptLaborWan(d);
  return l ? '本中心月薪 ¥' + l.salaryWan + ' 万 + 社保公积金 ¥' +
    l.socialWan + ' 万另计（' + l.people + ' 人）'
    : '本中心月薪与社保暂缺';
}
function _hqMonthElapsedPct() {
  try {
    var day = (typeof gDay !== 'undefined' && typeof gDay === 'number')
      ? gDay : (GAME && GAME.state && GAME.state.time && GAME.state.time.day);
    var dt = (typeof gameDate === 'function' && day) ? gameDate(day)
      : new Date(2026, 4, 4 + (Math.floor(day || 214) - 1));
    var dim = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
    return Math.max(0, Math.min(100, Math.round(dt.getDate() / dim * 100)));
  } catch (e) { return 0; }
}
function hqRefSummary() {
  var base = null;
  try {
    if (typeof hqDecorOpsSummary === 'function') base = hqDecorOpsSummary();
  } catch (e) { base = null; }
  if (!base || !Array.isArray(base.depts)) {
    var cap = 0, budgetWan = 0, effW = 0, effWt = 0;
    var rows = DEPTS.map(function (d) {
      var hc = Math.max(0, Math.floor(_hqRefNum(d && d.hc, 0)));
      var eff = _hqRefNum(d && d.eff, 0);
      try {
        if (typeof deptEffLive === 'function') eff = _hqRefNum(deptEffLive(d), eff);
      } catch (e2) {}
      eff = Math.round(Math.max(0, Math.min(100, eff)));
      cap += hc;
      budgetWan += deptBudgetLiveWan(d);
      if (hc > 0) { effW += eff * hc; effWt += hc; }
      return {
        id: d.id, name: d.name, lead: d.lead || '', onDuty: hc, cap: hc,
        eff: eff, level: eff >= 94 ? 4 : eff >= 90 ? 3 : eff >= 86 ? 2 : 1,
        budgetWan: deptBudgetLiveWan(d),
        usedPct: _hqMonthElapsedPct(), usedKnown: false,
      };
    });
    var stores = 0, storesGz = 0, staff = cap;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.state) {
        if (GAME.state.stores) {
          stores = Math.max(0, Math.floor(_hqRefNum(GAME.state.stores.total, 0)));
          storesGz = Math.max(0, Math.floor(_hqRefNum(GAME.state.stores.gz, 0)));
        }
        var list = GAME.state.employees && GAME.state.employees.list;
        if (Array.isArray(list) && list.length) {
          staff = list.filter(function (p) {
            return p && p.status !== '离职' && p.status !== '已离职';
          }).length;
        }
      }
    } catch (e3) {}
    base = {
      staff: staff, staffCap: cap,
      fillRate: cap > 0 ? staff / cap : 0,
      effAvg: effWt > 0 ? Math.round(effW / effWt) : 0,
      budgetMonthlyWan: Math.round(budgetWan),
      stores: stores, storesGz: storesGz,
      factor: 1, bonusPct: 0, area: 0, tierName: '', depts: rows,
    };
  }
  /* 待审批与账上现金：指挥大屏盯的就是这两件急事。只数
   * 已经摆上桌的单子，不为了看一眼就新开一摞。 */
  var pending = 0, cash = null;
  try {
    if (typeof APPR !== 'undefined' && Array.isArray(APPR)) {
      pending = APPR.filter(function (a) { return a && a.status === '待审批'; }).length;
    }
  } catch (e4) {}
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.cash === 'function') {
      var c = GAME.sel.cash();
      if (typeof c === 'number' && isFinite(c)) cash = c;
    }
  } catch (e5) {}
  var bonus = _hqRefNum(base.bonusPct, 0);
  return {
    staff: Math.max(0, Math.floor(_hqRefNum(base.staff, 0))),
    staffCap: Math.max(0, Math.floor(_hqRefNum(base.staffCap, 0))),
    fillRate: Math.max(0, _hqRefNum(base.fillRate, 0)),
    effAvg: Math.round(Math.max(0, Math.min(100, _hqRefNum(base.effAvg, 0)))),
    budgetMonthlyWan: Math.round(DEPTS.reduce(function (n, d) { return n + deptBudgetLiveWan(d); }, 0)), /* v4.29 照营收比例现算，不用装修汇总的种子合计 */
    stores: Math.max(0, Math.floor(_hqRefNum(base.stores, 0))),
    storesGz: Math.max(0, Math.floor(_hqRefNum(base.storesGz, 0))),
    factor: _hqRefNum(base.factor, 1),
    bonusPct: Math.round(bonus * 10) / 10,
    area: Math.max(0, Math.round(_hqRefNum(base.area, 0))),
    tierName: typeof base.tierName === 'string' ? base.tierName : '',
    pending: pending, cash: cash,
    depts: base.depts.map(function (d) {
      return {
        id: d.id, name: String(d.name || ''), lead: String(d.lead || ''),
        onDuty: Math.max(0, Math.floor(_hqRefNum(d.onDuty, 0))),
        cap: Math.max(0, Math.floor(_hqRefNum(d.cap, 0))),
        eff: Math.round(Math.max(0, Math.min(100, _hqRefNum(d.eff, 0)))),
        level: Math.max(1, Math.min(4, Math.floor(_hqRefNum(d.level, 1)))),
        budgetWan: (function () { var dd = DEPTS.filter(function (x) { return x.id === d.id; })[0]; return dd ? deptBudgetLiveWan(dd) : Math.max(0, _hqRefNum(d.budgetWan, 0)); })(),
        usedPct: _hqMonthElapsedPct(), usedKnown: false,
      };
    }),
  };
}
/* 部门卡小图：照这个中心当下的样子画它工区的一角——窗外
 * 楼群、工位排数随编制走、坐着的人随在岗走、墙上小屏的
 * 柱子随办事效率走，都是程序画的，不贴照片。画好的小图
 * 暂存起来复用，存满了先丢最久没看的；关掉总部整层时
 * 一并放掉，不进存档、不花钱。画布用不了就回空，卡片
 * 照样看字。 */
var HQ_DEPT_THUMB_CAP = 28;
var _hqDeptThumbCache = Object.create(null);
var _hqDeptThumbOrder = [];
function _hqDeptThumbHash(t) {
  var h = 2166136261, s = String(t || '');
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}
function hqDeptThumbCacheSize() { return _hqDeptThumbOrder.length; }
function hqDeptThumbClear() {
  _hqDeptThumbCache = Object.create(null);
  _hqDeptThumbOrder = [];
}
function hqDeptThumb(dept) {
  if (!dept || typeof dept !== 'object') return '';
  var onDuty = Math.max(0, Math.floor(_hqRefNum(dept.onDuty, 0)));
  var cap = Math.max(0, Math.floor(_hqRefNum(dept.cap, 0)));
  var eff = Math.round(Math.max(0, Math.min(100, _hqRefNum(dept.eff, 0))));
  var key = String(dept.id || dept.name || '') + '|' + onDuty + '|' + cap +
    '|' + Math.floor(eff / 5) + '|' + Math.floor(_hqRefNum(dept.level, 1));
  var hit = _hqDeptThumbCache[key];
  if (hit) {
    var at = _hqDeptThumbOrder.indexOf(key);
    if (at >= 0) { _hqDeptThumbOrder.splice(at, 1); _hqDeptThumbOrder.push(key); }
    return hit;
  }
  try {
    if (typeof document === 'undefined' || !document.createElement) return '';
    var c = document.createElement('canvas');
    if (!c || typeof c.getContext !== 'function' ||
        typeof c.toDataURL !== 'function') return '';
    c.width = 240; c.height = 150;
    var ctx = c.getContext('2d');
    if (!ctx) return '';
    var seed = _hqDeptThumbHash(String(dept.id || '') + String(dept.name || ''));
    var hues = ['#2e8b6e', '#2e6d8c', '#b07a3f', '#7a5aa0',
      '#c05a4a', '#3a9a8c', '#c99a2e', '#4a86a8'];
    var hue = hues[seed % hues.length];
    var i, x, y;
    /* 窗外：晴空与楼群，整面玻璃幕墙的竖框压在最前面 */
    var sky = ctx.createLinearGradient(0, 0, 0, 86);
    sky.addColorStop(0, '#a8d4f2'); sky.addColorStop(1, '#eaf6ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 240, 86);
    for (i = 0; i < 9; i++) {
      var tw = 20 + ((seed >> (i % 8)) + i * 13) % 22;
      var th = 34 + ((seed >> ((i + 3) % 8)) + i * 19) % 46;
      var tx = i * 27 - 4;
      ctx.fillStyle = i % 2 ? 'rgba(125,148,168,.85)' : 'rgba(95,122,148,.9)';
      ctx.fillRect(tx, 86 - th, tw, th);
      ctx.fillStyle = 'rgba(230,244,252,.9)';
      for (y = 86 - th + 5; y < 80; y += 9) {
        for (x = tx + 3; x < tx + tw - 4; x += 7) {
          if (((x * 31 + y * 17 + seed) % 4) !== 0) ctx.fillRect(x, y, 4, 5);
        }
      }
    }
    ctx.strokeStyle = 'rgba(90,110,128,.65)'; ctx.lineWidth = 2;
    for (x = 0; x <= 240; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 86); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, 43); ctx.lineTo(240, 43); ctx.stroke();
    /* 地面：原木地板向里收，地毯染这个中心自己的颜色 */
    ctx.fillStyle = '#e6c294';
    ctx.beginPath();
    ctx.moveTo(0, 150); ctx.lineTo(240, 150); ctx.lineTo(216, 84);
    ctx.lineTo(24, 84); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(178,138,88,.55)'; ctx.lineWidth = 1;
    for (i = 0; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 40, 150); ctx.lineTo(24 + i * 32, 84); ctx.stroke();
    }
    ctx.globalAlpha = 0.22; ctx.fillStyle = hue;
    ctx.beginPath();
    ctx.moveTo(38, 146); ctx.lineTo(204, 146); ctx.lineTo(192, 96);
    ctx.lineTo(50, 96); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    /* 墙上小屏：柱子高低就是这个中心办事的利索程度 */
    ctx.fillStyle = '#10263f'; ctx.fillRect(172, 12, 58, 40);
    ctx.strokeStyle = '#d4ab52'; ctx.lineWidth = 2;
    ctx.strokeRect(172, 12, 58, 40);
    for (i = 0; i < 5; i++) {
      var bh = 6 + Math.round((eff / 100) * 22 * (0.55 + ((seed + i * 7) % 5) / 8));
      ctx.fillStyle = i % 2 ? '#53b7f5' : '#35e0a1';
      ctx.fillRect(178 + i * 10, 48 - bh, 6, bh);
    }
    /* 吊灯与绿植 */
    for (i = 0; i < 3; i++) {
      var lx = 52 + i * 58;
      ctx.strokeStyle = 'rgba(60,50,40,.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 14); ctx.stroke();
      ctx.fillStyle = 'rgba(255,214,140,.35)';
      ctx.beginPath(); ctx.arc(lx, 20, 13, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#d4ab52';
      ctx.beginPath(); ctx.arc(lx, 18, 5, 0, 6.3); ctx.fill();
    }
    ctx.fillStyle = '#c06a4a'; ctx.fillRect(10, 122, 16, 14);
    ctx.fillStyle = '#4da35e';
    [[18, 112, 11], [10, 118, 8], [27, 118, 8]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, 6.3); ctx.fill();
    });
    /* 工位三排：排数随编制、坐着的人随在岗，空位只剩椅子 */
    var rows = cap >= 30 ? 3 : cap >= 14 ? 3 : 2;
    var colsN = 3, seats = rows * colsN;
    var fill = cap > 0 ? Math.max(0, Math.min(1, onDuty / cap)) : 0;
    var seated = Math.round(fill * seats);
    var order = [];
    for (i = 0; i < seats; i++) order.push((i * 5 + seed) % seats);
    var clothes = ['#3a5a7d', '#8a4b3a', '#2e8b6e', '#5a4a7d', '#b07a3f', '#7d94a8'];
    var seatIdx = 0;
    for (var r = 0; r < rows; r++) {
      var sc = 0.72 + r * 0.24;
      var dy = 92 + r * 19;
      for (var cc = 0; cc < colsN; cc++) {
        var dx = 58 + cc * 56 - r * 8;
        var dw = 44 * sc, dh = 9 * sc;
        /* 椅子与坐着的人（在桌子后面先画） */
        var isSeated = order.indexOf(seatIdx) < seated;
        ctx.fillStyle = '#b8b0a4';
        ctx.fillRect(dx + dw * 0.32, dy - 13 * sc, dw * 0.36, 12 * sc);
        if (isSeated) {
          ctx.fillStyle = clothes[(seed + seatIdx * 3) % clothes.length];
          ctx.fillRect(dx + dw * 0.34, dy - 15 * sc, dw * 0.32, 13 * sc);
          ctx.fillStyle = '#f2c9a4';
          ctx.beginPath();
          ctx.arc(dx + dw * 0.5, dy - 19 * sc, 5.2 * sc, 0, 6.3); ctx.fill();
          ctx.fillStyle = '#3a2e26';
          ctx.beginPath();
          ctx.arc(dx + dw * 0.5, dy - 21 * sc, 5.2 * sc, 3.4, 6.0); ctx.fill();
        }
        /* 桌面、桌腿、亮着的屏幕 */
        ctx.fillStyle = '#f0c48c';
        ctx.beginPath();
        ctx.moveTo(dx, dy); ctx.lineTo(dx + dw, dy);
        ctx.lineTo(dx + dw - 5 * sc, dy + dh); ctx.lineTo(dx + 5 * sc, dy + dh);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#9a683c';
        ctx.fillRect(dx + 4 * sc, dy + dh, 3 * sc, 8 * sc);
        ctx.fillRect(dx + dw - 7 * sc, dy + dh, 3 * sc, 8 * sc);
        ctx.fillStyle = '#14202c';
        ctx.fillRect(dx + dw * 0.36, dy - 11 * sc, dw * 0.3, 9 * sc);
        ctx.fillStyle = isSeated ? '#7fd4f2' : 'rgba(127,180,210,.45)';
        ctx.fillRect(dx + dw * 0.39, dy - 9.5 * sc, dw * 0.24, 6 * sc);
        seatIdx += 1;
      }
    }
    /* 品牌色带压底边，一眼认出是行无疆的工区 */
    ctx.fillStyle = hue; ctx.fillRect(0, 146, 240, 4);
    var url = c.toDataURL('image/png');
    if (typeof url !== 'string' || url.indexOf('data:image/') !== 0 ||
        url.length > 160000) return '';
    _hqDeptThumbCache[key] = url;
    _hqDeptThumbOrder.push(key);
    while (_hqDeptThumbOrder.length > HQ_DEPT_THUMB_CAP) {
      delete _hqDeptThumbCache[_hqDeptThumbOrder.shift()];
    }
    return url;
  } catch (e) { return ''; }
}
/* 部门卡左边的工区小图；画不出来就用这个中心自己的颜色
 * 顶上，卡片不塌。 */
function hqDeptThumbHTML(dept, w, h) {
  w = Math.max(24, Math.floor(_hqRefNum(w, 76)));
  h = Math.max(18, Math.floor(_hqRefNum(h, 52)));
  var url = hqDeptThumb(dept);
  var name = _hqRefEsc(dept && dept.name ? dept.name : '总部');
  if (url) {
    return '<img src="' + url + '" alt="' + name + '的工区" style="width:' +
      w + 'px;height:' + h + 'px;flex:none;object-fit:cover;border-radius:6px;' +
      'border:1px solid #2b5a7d;display:block">';
  }
  var hues = ['#2e8b6e', '#2e6d8c', '#b07a3f', '#7a5aa0', '#c05a4a', '#3a9a8c'];
  var hue = hues[_hqDeptThumbHash(String((dept && dept.id) || '')) % hues.length];
  return '<div aria-hidden="true" style="width:' + w + 'px;height:' + h +
    'px;flex:none;border-radius:6px;border:1px solid #2b5a7d;display:flex;' +
    'align-items:center;justify-content:center;color:#fff;font-weight:700;' +
    'font-size:18px;background:linear-gradient(145deg,' + hue + ',#122c47)">' +
    _hqRefEsc(String((dept && dept.name) || '总').charAt(0)) + '</div>';
}
/* 指挥大屏区当下盯着什么：覆盖门店、办事效率、待审批、
 * 账上现金都读真账，再把最需要盯紧的三个中心挑出来。
 * 只读，不写任何状态。 */
function hqCommandZoneSummary(sum) {
  sum = sum || hqRefSummary();
  var watch = (sum.depts || []).slice().sort(function (a, b) {
    return (a.eff - b.eff) || (b.cap - a.cap);
  }).slice(0, 3).map(function (d) {
    return { id: d.id, name: d.name, eff: d.eff, onDuty: d.onDuty, cap: d.cap };
  });
  return {
    stores: sum.stores, storesGz: sum.storesGz, effAvg: sum.effAvg,
    pending: sum.pending, cash: sum.cash, staff: sum.staff,
    staffCap: sum.staffCap, bonusPct: sum.bonusPct,
    budgetMonthlyWan: sum.budgetMonthlyWan, seats: 3,
    watch: watch,
    bars: (sum.depts || []).map(function (d) {
      return {
        name: String(d.name || '').replace('管理中心', '').replace('中心', ''),
        eff: d.eff,
      };
    }),
  };
}

/* 右侧部门与人员一列：每个中心在岗几人、办事多利索，
 * 预算用掉多少，一眼看完，点不点都不花钱。 */
function hqRefPanelHTML(sum) {
  sum = sum || hqRefSummary();
  var cards = sum.depts.map(function (d) {
    var effColor = d.eff >= 92 ? '#7BC98F' : d.eff >= 86 ? '#EAF2FB' : '#F5C86B';
    var barColor = d.usedPct > 75 ? '#FF9D5C' : '#53B7F5';
    return '<div style="background:rgba(20,48,76,.72);border:1px solid #234a6b;' +
      'border-left:3px solid #d4ab52;border-radius:8px;padding:7px 9px">' +
      '<div style="display:flex;gap:9px;align-items:flex-start">' +
      hqDeptThumbHTML(d, 76, 52) +
      '<div style="flex:1;min-width:0">' +
      '<div style="font-size:13px;font-weight:700;color:#fff">' + _hqRefEsc(d.name) +
      '<span style="color:#f2c14e;margin-left:6px">Lv.' + d.level + '</span></div>' +
      '<div style="font-size:12px;color:#9fc6dd;line-height:1.55;margin-top:2px">' +
      _hqRefEsc(d.lead) + '<br>在岗 ' + d.onDuty + ' / ' + d.cap + ' 人 · 效率 ' +
      '<b style="color:' + effColor + '">' + d.eff + '%</b> · 非人力月预算 ¥' +
      d.budgetWan + ' 万</div></div></div>' +
      '<div style="height:5px;border-radius:3px;background:rgba(255,255,255,.12);' +
      'overflow:hidden;margin-top:5px"><i style="display:block;height:100%;width:' +
      d.usedPct + '%;background:' + barColor + '"></i></div>' +
      '<div style="font-size:11px;color:#7d9db8;margin-top:3px">非人力预算消耗暂缺 · 人力另计 · 本月已过 ' +
      d.usedPct + '%</div></div>';
  }).join('');
  return '<div style="border:1px solid #8a6d2f;border-radius:10px;' +
    'background:linear-gradient(180deg,#10263f,#0c1e33);padding:9px 11px">' +
    '<h4 style="margin:0 0 8px;font-size:13.5px;color:#f2d492">总部部门与人员</h4>' +
    '<div style="max-height:428px;overflow-y:auto;display:flex;' +
    'flex-direction:column;gap:7px">' +
    (cards || '<div style="color:#9fc6dd;font-size:12.5px">各中心的人还没到齐。</div>') +
    '</div></div>';
}
/* 底部数据条：员工、效率、运转成本、覆盖门店、办公加成。 */
function hqRefStripHTML(sum) {
  sum = sum || hqRefSummary();
  var bonus = (sum.bonusPct > 0 ? '+' : '') + sum.bonusPct.toFixed(1) + '%';
  var bonusColor = sum.bonusPct > 0 ? '#7BC98F' : sum.bonusPct < 0 ? '#FF9D9D' : '#f2d492';
  var cell = function (label, value, note, color) {
    return '<span>' + label + ' <b style="color:' + (color || '#f2d492') +
      ';font-size:16px">' + value + '</b>' +
      (note ? '<span style="color:#7d9db8"> ' + note + '</span>' : '') + '</span>';
  };
  return '<div style="display:flex;align-items:center;gap:26px;flex-wrap:wrap;' +
    'margin-top:12px;padding:10px 16px;border:1px solid #8a6d2f;border-radius:10px;' +
    'background:linear-gradient(180deg,#0e2a47,#0a1c30);font-size:12.5px;color:#9fc6dd">' +
    cell('总部员工总数', sum.staff + ' / ' + sum.staffCap + ' 人',
      '满编率 ' + Math.round(sum.fillRate * 100) + '%') +
    cell('总部运营效率', sum.effAvg + '%', sum.effAvg >= 92 ? '高效' : '') +
    cell('非人力运转额度', '¥' + sum.budgetMonthlyWan + ' 万/月', '各中心非人力月预算合计 · 人力另计') +
    cell('全国覆盖门店', sum.stores + ' 家', '广州本市 ' + sum.storesGz + ' 家') +
    cell('总部办公提升', bonus, '摆得越舒服，大家办事越顺', bonusColor) +
    '</div>';
}
/* 指挥大屏浮卡：进了总部装修，左上角一张小屏盯着门店、
 * 待审批与账上现金，点开看全、点收起让开楼面。只读数，
 * 每几秒自己对一次账；关掉装修它跟着一起走，不留尾巴。
 * 画面出不来时这张卡照样能看。 */
var _hqRefOverlayTimer = null;
function hqRefMountOverlay() {
  try {
    if (typeof document === 'undefined' || !document.getElementById ||
        !document.createElement) return false;
    var root = document.getElementById('hqDecorRoot');
    if (!root || !root.appendChild) return false;
    var stage = (typeof root.querySelector === 'function')
      ? root.querySelector('#hq3Stage') : null;
    var host = stage || root;
    var old = (typeof host.querySelector === 'function')
      ? host.querySelector('#hqRefScreen') : null;
    if (old) return true;
    var card = document.createElement('div');
    card.id = 'hqRefScreen';
    card.style.cssText = 'position:absolute;left:12px;top:52px;z-index:6;' +
      'width:262px;background:rgba(8,24,42,.92);border:1px solid #8a6d2f;' +
      'border-radius:10px;padding:9px 11px;color:#cfe6f5;' +
      'font-family:"PingFang SC","Microsoft YaHei",sans-serif';
    var open = true;
    function paint() {
      var s = hqCommandZoneSummary();
      var cashTxt = s.cash == null ? '—'
        : '¥' + (Math.round(s.cash / 100) / 100).toLocaleString() + ' 万';
      /* 数据墙上各中心的效率柱，矮的那几根就是要盯紧的 */
      var bars = s.bars.map(function (b) {
        var bh = Math.max(3, Math.round(b.eff * 0.34));
        var bc = b.eff >= 92 ? '#35e0a1' : b.eff >= 88 ? '#53b7f5' : '#f5c86b';
        return '<span title="' + _hqRefEsc(b.name) + ' ' + b.eff +
          '%" style="flex:1;display:flex;align-items:flex-end;height:36px">' +
          '<i style="display:block;width:100%;height:' + bh +
          'px;background:' + bc + ';border-radius:2px 2px 0 0"></i></span>';
      }).join('');
      var watch = s.watch.map(function (d) {
        return '<div style="display:flex;justify-content:space-between;' +
          'font-size:11.5px;color:#cfe6f5;line-height:1.7"><span>' +
          _hqRefEsc(d.name) + '</span><span>在岗 ' + d.onDuty + '/' + d.cap +
          ' · <b style="color:#f5c86b">' + d.eff + '%</b></span></div>';
      }).join('');
      card.innerHTML =
        '<div style="display:flex;align-items:center;gap:8px">' +
        '<b style="color:#f2d492;font-size:13.5px">指挥大屏</b>' +
        '<span style="color:#7d9db8;font-size:11.5px">各家门店盯着调度</span>' +
        '<button type="button" data-hqref-toggle="1" style="margin-left:auto;' +
        'background:#14304c;color:#cfe6f5;border:1px solid #26506f;' +
        'border-radius:6px;padding:2px 8px;cursor:pointer;font-size:12px">' +
        (open ? '收起' : '展开') + '</button></div>' +
        (open
          ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px 10px;' +
            'margin-top:8px;font-size:12px;color:#9fc6dd">' +
            '<span>覆盖门店<br><b style="color:#fff;font-size:16px">' + s.stores +
            ' 家</b></span>' +
            '<span>总部运营效率<br><b style="color:#7BC98F;font-size:16px">' +
            s.effAvg + '%</b></span>' +
            '<span>待审批<br><b style="color:#F5C86B;font-size:16px">' + s.pending +
            ' 件</b></span>' +
            '<span>账上现金<br><b style="color:#f2d492;font-size:16px">' + cashTxt +
            '</b></span>' +
            '<span>总部在岗<br><b style="color:#fff;font-size:16px">' + s.staff +
            ' 人</b></span>' +
            '<span>办公提升<br><b style="color:#7BC98F;font-size:16px">' +
            (s.bonusPct > 0 ? '+' : '') + s.bonusPct.toFixed(1) + '%</b></span>' +
            '</div>' +
            '<div style="margin-top:9px;border-top:1px solid #234a6b;' +
            'padding-top:7px"><div style="font-size:11.5px;color:#7d9db8">' +
            '各中心办事效率 · 屏前 ' + s.seats + ' 个调度席位盯着</div>' +
            '<div style="display:flex;gap:3px;margin-top:4px">' + bars + '</div>' +
            '<div style="font-size:11.5px;color:#7d9db8;margin-top:7px">' +
            '这会儿盯紧的中心</div>' + watch + '</div>'
          : '');
      var btn = (typeof card.querySelector === 'function')
        ? card.querySelector('[data-hqref-toggle]') : null;
      if (btn && btn.addEventListener) {
        btn.addEventListener('click', function () { open = !open; paint(); });
      }
    }
    paint();
    host.appendChild(card);
    if (_hqRefOverlayTimer != null && typeof clearInterval === 'function') {
      clearInterval(_hqRefOverlayTimer);
    }
    if (typeof setInterval === 'function') {
      _hqRefOverlayTimer = setInterval(function () {
        /* 装修关了、卡不在页面上了，就停表，不空转。 */
        var alive = false;
        try {
          alive = !!(document.getElementById('hqDecorRoot') &&
            card.isConnected !== false && card.parentNode);
        } catch (e) { alive = false; }
        if (!alive) {
          clearInterval(_hqRefOverlayTimer);
          _hqRefOverlayTimer = null;
          return;
        }
        if (typeof document !== 'undefined' && document.hidden) return;
        paint();
      }, 5000);
    }
    return true;
  } catch (e) { return false; }
}

function secHQ(B, tab) {
  if (typeof orgEnsure === 'function') orgEnsure();
  $('#sheetTitle').textContent = '行无疆总部'; $('#sheetSub').textContent = DEPTS.length + ' 大中心'; $('#sheetCrumb').textContent = '';
  if (tab === '总部总览') curDept = null;
  if (tab === '组织架构') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return hqOrg(B); }
  if (tab === '审批中心') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return hqApprovals(B); }
  if (tab === '跨部门系统') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return renderCrossHub(B); }
  if (curDept) { setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], ''); return deptWorkbench(B, curDept, 0); }
  setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], '总部总览');
  var _deptTblFailed = false;
  $('#sheetSub').textContent = DEPTS.length + ' 大中心';
  const totHc = DEPTS.reduce((n, d) => n + d.hc, 0), totBud = DEPTS.reduce((n, d) => n + deptBudgetLiveWan(d), 0);
  const hqSum = hqRefSummary();
  const hqBonus = (hqSum.bonusPct > 0 ? '+' : '') + hqSum.bonusPct.toFixed(1) + '%';
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>行无疆总部' + (hqSum.tierName ? ' · ' + _hqRefEsc(hqSum.tierName) : '') + (hqSum.area ? ' · ' + hqSum.area + '㎡' : '') + '</h4><div style="display:flex;gap:26px;font-size:12.5px;color:var(--mut);font-weight:700;flex-wrap:wrap"><span>总部运营效率 <b style="color:#fff">' + hqSum.effAvg + '%</b></span><span>办公提升 <b style="color:' + (hqSum.bonusPct < 0 ? '#FF9D9D' : '#7BC98F') + '">' + hqBonus + '</b></span><span>总部员工 <b style="color:#fff">' + hqSum.staff + ' / ' + (hqSum.staffCap || totHc) + ' 人</b></span><span>部门非人力月预算 <b style="color:#fff">¥' + (hqSum.budgetMonthlyWan || totBud) + ' 万</b>（人力另计）</span><span>待审批汇总 <b style="color:#F5C86B">' + apprCount() + ' 件</b></span><span style="margin-left:auto">覆盖门店 ' + hqSum.stores + ' 家 · 本市 ' + hqSum.storesGz + ' 家</span><button type="button" class="actBtn" id="hqDecorBtn" style="margin-left:14px">进总部装修</button></div><div class="progWrap"><i style="width:' + Math.max(0, Math.min(100, Math.round(hqSum.fillRate * 100))) + '%"></i></div></div>' +
    '<div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1 1 520px;min-width:0"><div id="deptTbl"><div class="imm-empty" role="status" aria-live="polite">正在打开部门名单…</div></div></div>' +
    '<div style="flex:0 1 300px;min-width:250px">' + hqRefPanelHTML(hqSum) + '</div></div>' +
    hqRefStripHTML(hqSum);
  if (typeof morningBriefMount === 'function') morningBriefMount(B);
  if (typeof cashCalMount === 'function') cashCalMount(B);
  if (typeof queueCareMount === 'function') queueCareMount(B);
  if (typeof patrolMount === 'function') patrolMount(B);
  if (typeof popOpsMount === 'function') popOpsMount(B);
  if (typeof popStreetMount === 'function') popStreetMount(B);
  if (typeof orgAlignMount === 'function') orgAlignMount(B);
  if (typeof orgExecMount === 'function') orgExecMount(B);
  if (typeof orgRegionMount === 'function') orgRegionMount(B);
  if (typeof orgStaffMount === 'function') orgStaffMount(B);
  if (typeof orgPageMount === 'function') orgPageMount(B);
  if (typeof orgDynMount === 'function') orgDynMount(B);
  if (typeof orgLoopMount === 'function') orgLoopMount(B);
  if (typeof orgPeopleMount === 'function') orgPeopleMount(B);
  if (typeof delegate347Mount === 'function') delegate347Mount(B);
  if (typeof orgReportMount === 'function') orgReportMount(B);
  if (typeof scene3d346Mount === 'function') scene3d346Mount(B);
  if (typeof assetlib348Mount === 'function') assetlib348Mount(B);
  if (typeof gov352Mount === 'function') gov352Mount(B);
  if (typeof govmap352Bind === 'function') govmap352Bind();
  if (typeof storeOrderMount === 'function') storeOrderMount(B);
  if (typeof fin3Mount === 'function') fin3Mount(B);
  /* v3.54 门店公共事业账单与成本结构三卡同挂财务卡旁：三表账簿总卡、
   * 各店账单汇总、门店成本结构，逐卡独立容器互不覆盖。 */
  try {
    if (typeof document !== 'undefined' && document.createElement) {
      var _u354Box = document.createElement('div'); _u354Box.id = 'utility354Box'; B.appendChild(_u354Box);
      try { if (typeof utility354Mount === 'function') utility354Mount(_u354Box); } catch (e) {}
      var _u354ListBox = document.createElement('div'); _u354ListBox.id = 'utility354ListBox'; B.appendChild(_u354ListBox);
      try { if (typeof utility354ListMount === 'function') utility354ListMount(_u354ListBox); } catch (e) {}
      var _c354Box = document.createElement('div'); _c354Box.id = 'cost354Box'; B.appendChild(_c354Box);
      try { if (typeof cost354Mount === 'function') cost354Mount(_c354Box); } catch (e) {}
      var _ue355Box = document.createElement('div'); _ue355Box.id = 'unitecon355Box'; B.appendChild(_ue355Box);
      try { if (typeof unitecon355Mount === 'function') unitecon355Mount(_ue355Box); } catch (e) {}
      var _sup356Box = document.createElement('div'); _sup356Box.id = 'supply356Box'; B.appendChild(_sup356Box);
      try { if (typeof supply356Mount === 'function') supply356Mount(_sup356Box); } catch (e) {}
      var _inv358Box = document.createElement('div'); _inv358Box.id = 'inv358Box'; B.appendChild(_inv358Box);
      try { if (typeof inv358Mount === 'function') inv358Mount(_inv358Box); } catch (e) {}
      var _equip359Box = document.createElement('div'); _equip359Box.id = 'equip359Box'; B.appendChild(_equip359Box);
      try { if (typeof equip359Mount === 'function') equip359Mount(_equip359Box); } catch (e) {}
      var _comp360Box = document.createElement('div'); _comp360Box.id = 'compliance360Box'; B.appendChild(_comp360Box);
      try { if (typeof compliance360Mount === 'function') compliance360Mount(_comp360Box); } catch (e) {}
      var _causal360Box = document.createElement('div'); _causal360Box.id = 'causal360Box'; B.appendChild(_causal360Box);
      try { if (typeof causal360Mount === 'function') causal360Mount(_causal360Box); } catch (e) {}
      var _emp362Box = document.createElement('div'); _emp362Box.id = 'employee362Box'; B.appendChild(_emp362Box);
      try { if (typeof employee362Mount === 'function') employee362Mount(_emp362Box); } catch (e) {}
      var _causal362Box = document.createElement('div'); _causal362Box.id = 'causal362Box'; B.appendChild(_causal362Box);
      try { if (typeof causal362Mount === 'function') causal362Mount(_causal362Box); } catch (e) {}
      var _funds363Box = document.createElement('div'); _funds363Box.id = 'funds363Box'; B.appendChild(_funds363Box);
      try { if (typeof funds363Mount === 'function') funds363Mount(_funds363Box); } catch (e) {}
      var _tax363Box = document.createElement('div'); _tax363Box.id = 'tax363Box'; B.appendChild(_tax363Box);
      try { if (typeof tax363Mount === 'function') tax363Mount(_tax363Box); } catch (e) {}
      var _causal363Box = document.createElement('div'); _causal363Box.id = 'causal363Box'; B.appendChild(_causal363Box);
      try { if (typeof causal363Mount === 'function') causal363Mount(_causal363Box); } catch (e) {}
      var _reg364Box = document.createElement('div'); _reg364Box.id = 'reg364Box'; B.appendChild(_reg364Box);
      try { if (typeof reg364Mount === 'function') reg364Mount(_reg364Box); } catch (e) {}
      var _causal364Box = document.createElement('div'); _causal364Box.id = 'causal364Box'; B.appendChild(_causal364Box);
      try { if (typeof causal364Mount === 'function') causal364Mount(_causal364Box); } catch (e) {}
      var _reg366Box = document.createElement('div'); _reg366Box.id = 'reg366Box'; B.appendChild(_reg366Box);
      try { if (typeof reg366Mount === 'function') reg366Mount(_reg366Box); } catch (e) {}
      var _causal366Box = document.createElement('div'); _causal366Box.id = 'causal366Box'; B.appendChild(_causal366Box);
      try { if (typeof causal366Mount === 'function') causal366Mount(_causal366Box); } catch (e) {}
      var _causal367Box = document.createElement('div'); _causal367Box.id = 'causal367Box'; B.appendChild(_causal367Box);
      try { if (typeof causal367Mount === 'function') causal367Mount(_causal367Box); } catch (e) {}
      var _tax367Box = document.createElement('div'); _tax367Box.id = 'tax367Box'; B.appendChild(_tax367Box);
      try { if (typeof tax367Mount === 'function') tax367Mount(_tax367Box); } catch (e) {}
      var _family367Box = document.createElement('div'); _family367Box.id = 'family367Box'; B.appendChild(_family367Box);
      try { if (typeof family367Mount === 'function') family367Mount(_family367Box); } catch (e) {}
      var _residents368Box = document.createElement('div'); _residents368Box.id = 'residents368Box'; B.appendChild(_residents368Box);
      try { if (typeof residents368Mount === 'function') residents368Mount(_residents368Box); } catch (e) {}
      var _marketing368Box = document.createElement('div'); _marketing368Box.id = 'marketing368Box'; B.appendChild(_marketing368Box);
      try { if (typeof marketing368Mount === 'function') marketing368Mount(_marketing368Box); } catch (e) {}
      var _wealth368Box = document.createElement('div'); _wealth368Box.id = 'wealth368Box'; B.appendChild(_wealth368Box);
      try { if (typeof wealth368Mount === 'function') wealth368Mount(_wealth368Box); } catch (e) {}
      var _org370Box = document.createElement('div'); _org370Box.id = 'org370Box'; B.appendChild(_org370Box);
      try { if (typeof org370Mount === 'function') org370Mount(_org370Box); } catch (e) {}
      var _fin371Box = document.createElement('div'); _fin371Box.id = 'fin371Box'; B.appendChild(_fin371Box);
      try { if (typeof fin371Mount === 'function') fin371Mount(_fin371Box); } catch (e) {}
      var _store371Box = document.createElement('div'); _store371Box.id = 'store371Box'; B.appendChild(_store371Box);
      try { if (typeof store371Mount === 'function') store371Mount(_store371Box); } catch (e) {}
      var _res372Box = document.createElement('div'); _res372Box.id = 'res372Box'; B.appendChild(_res372Box);
      try { if (typeof res372Mount === 'function') res372Mount(_res372Box); } catch (e) {}
      var _wealth372Box = document.createElement('div'); _wealth372Box.id = 'wealth372Box'; B.appendChild(_wealth372Box);
      try { if (typeof wealth372Mount === 'function') wealth372Mount(_wealth372Box); } catch (e) {}
      var _supply374Box = document.createElement('div'); _supply374Box.id = 'supply374Box'; B.appendChild(_supply374Box);
      try { if (typeof supply374Mount === 'function') supply374Mount(_supply374Box); } catch (e) {}
      var _member375Box = document.createElement('div'); _member375Box.id = 'member375Box'; B.appendChild(_member375Box);
      try { if (typeof member375Mount === 'function') member375Mount(_member375Box); } catch (e) {}
      var _org375Box = document.createElement('div'); _org375Box.id = 'org375Box'; B.appendChild(_org375Box);
      try { if (typeof org375Mount === 'function') org375Mount(_org375Box); } catch (e) {}
      var _delivery376Box = document.createElement('div'); _delivery376Box.id = 'delivery376Box'; B.appendChild(_delivery376Box);
      try { if (typeof delivery376Mount === 'function') delivery376Mount(_delivery376Box); } catch (e) {}
      var _dish376Box = document.createElement('div'); _dish376Box.id = 'dish376Box'; B.appendChild(_dish376Box);
      try { if (typeof dish376Mount === 'function') dish376Mount(_dish376Box); } catch (e) {}
      var _people378Box = document.createElement('div'); _people378Box.id = 'people378Box'; B.appendChild(_people378Box);
      try { if (typeof people378Mount === 'function') people378Mount(_people378Box); } catch (e) {}
      var _credit378Box = document.createElement('div'); _credit378Box.id = 'credit378Box'; B.appendChild(_credit378Box);
      try { if (typeof credit378Mount === 'function') credit378Mount(_credit378Box); } catch (e) {}
      var _rent379Box = document.createElement('div'); _rent379Box.id = 'rent379Box'; B.appendChild(_rent379Box);
      try { if (typeof rent379Mount === 'function') rent379Mount(_rent379Box); } catch (e) {}
      var _cannibal379Box = document.createElement('div'); _cannibal379Box.id = 'cannibal379Box'; B.appendChild(_cannibal379Box);
      try { if (typeof cannibal379Mount === 'function') cannibal379Mount(_cannibal379Box); } catch (e) {}
      var _price380Box = document.createElement('div'); _price380Box.id = 'price380Box'; B.appendChild(_price380Box);
      try { if (typeof price380Mount === 'function') price380Mount(_price380Box); } catch (e) {}
      var _delivery380Box = document.createElement('div'); _delivery380Box.id = 'delivery380Box'; B.appendChild(_delivery380Box);
      try { if (typeof delivery380Mount === 'function') delivery380Mount(_delivery380Box); } catch (e) {}
      var _ingredient380Box = document.createElement('div'); _ingredient380Box.id = 'ingredient380Box'; B.appendChild(_ingredient380Box);
      try { if (typeof ingredient380Mount === 'function') ingredient380Mount(_ingredient380Box); } catch (e) {}
      var _supplier382Box = document.createElement('div'); _supplier382Box.id = 'supplier382Box'; B.appendChild(_supplier382Box);
      try { if (typeof supplier382Mount === 'function') supplier382Mount(_supplier382Box); } catch (e) {}
      var _member382Box = document.createElement('div'); _member382Box.id = 'member382Box'; B.appendChild(_member382Box);
      try { if (typeof member382Mount === 'function') member382Mount(_member382Box); } catch (e) {}
      var _ingredient382Box = document.createElement('div'); _ingredient382Box.id = 'ingredient382Box'; B.appendChild(_ingredient382Box);
      try { if (typeof ingredient382Mount === 'function') ingredient382Mount(_ingredient382Box); } catch (e) {}
      var _chain383aBox = document.createElement('div'); _chain383aBox.id = 'chain383aBox'; B.appendChild(_chain383aBox);
      try { if (typeof chain383aMount === 'function') chain383aMount(_chain383aBox); } catch (e) {}
      var _chain383bBox = document.createElement('div'); _chain383bBox.id = 'chain383bBox'; B.appendChild(_chain383bBox);
      try { if (typeof chain383bMount === 'function') chain383bMount(_chain383bBox); } catch (e) {}
      var _asset383Box = document.createElement('div'); _asset383Box.id = 'asset383Box'; B.appendChild(_asset383Box);
      try { if (typeof asset383Mount === 'function') asset383Mount(_asset383Box); } catch (e) {}
      var _chain384aBox = document.createElement('div'); _chain384aBox.id = 'chain384aBox'; B.appendChild(_chain384aBox);
      try { if (typeof chain384aMount === 'function') chain384aMount(_chain384aBox); } catch (e) {}
      var _chain384bBox = document.createElement('div'); _chain384bBox.id = 'chain384bBox'; B.appendChild(_chain384bBox);
      try { if (typeof chain384bMount === 'function') chain384bMount(_chain384bBox); } catch (e) {}
      var _asset384Box = document.createElement('div'); _asset384Box.id = 'asset384Box'; B.appendChild(_asset384Box);
      try { if (typeof asset384Mount === 'function') asset384Mount(_asset384Box); } catch (e) {}
      var _chain386aBox = document.createElement('div'); _chain386aBox.id = 'chain386aBox'; B.appendChild(_chain386aBox);
      try { if (typeof chain386aMount === 'function') chain386aMount(_chain386aBox); } catch (e) {}
      var _chain386bBox = document.createElement('div'); _chain386bBox.id = 'chain386bBox'; B.appendChild(_chain386bBox);
      try { if (typeof chain386bMount === 'function') chain386bMount(_chain386bBox); } catch (e) {}
      var _asset386Box = document.createElement('div'); _asset386Box.id = 'asset386Box'; B.appendChild(_asset386Box);
      try { if (typeof asset386Mount === 'function') asset386Mount(_asset386Box); } catch (e) {}
      var _chain387aBox = document.createElement('div'); _chain387aBox.id = 'chain387aBox'; B.appendChild(_chain387aBox);
      try { if (typeof chain387aMount === 'function') chain387aMount(_chain387aBox); } catch (e) {}
      var _chain387bBox = document.createElement('div'); _chain387bBox.id = 'chain387bBox'; B.appendChild(_chain387bBox);
      try { if (typeof chain387bMount === 'function') chain387bMount(_chain387bBox); } catch (e) {}
      var _asset387Box = document.createElement('div'); _asset387Box.id = 'asset387Box'; B.appendChild(_asset387Box);
      try { if (typeof asset387Mount === 'function') asset387Mount(_asset387Box); } catch (e) {}
      var _chain388aBox = document.createElement('div'); _chain388aBox.id = 'chain388aBox'; B.appendChild(_chain388aBox);
      try { if (typeof chain388aMount === 'function') chain388aMount(_chain388aBox); } catch (e) {}
      var _chain388bBox = document.createElement('div'); _chain388bBox.id = 'chain388bBox'; B.appendChild(_chain388bBox);
      try { if (typeof chain388bMount === 'function') chain388bMount(_chain388bBox); } catch (e) {}
      var _asset388Box = document.createElement('div'); _asset388Box.id = 'asset388Box'; B.appendChild(_asset388Box);
      try { if (typeof asset388Mount === 'function') asset388Mount(_asset388Box); } catch (e) {}
      var _chain390aBox = document.createElement('div'); _chain390aBox.id = 'chain390aBox'; B.appendChild(_chain390aBox);
      try { if (typeof chain390aMount === 'function') chain390aMount(_chain390aBox); } catch (e) {}
      var _chain390bBox = document.createElement('div'); _chain390bBox.id = 'chain390bBox'; B.appendChild(_chain390bBox);
      try { if (typeof chain390bMount === 'function') chain390bMount(_chain390bBox); } catch (e) {}
      var _asset390Box = document.createElement('div'); _asset390Box.id = 'asset390Box'; B.appendChild(_asset390Box);
      try { if (typeof asset390Mount === 'function') asset390Mount(_asset390Box); } catch (e) {}
      var _chain391aBox = document.createElement('div'); _chain391aBox.id = 'chain391aBox'; B.appendChild(_chain391aBox);
      try { if (typeof chain391aMount === 'function') chain391aMount(_chain391aBox); } catch (e) {}
      var _chain391bBox = document.createElement('div'); _chain391bBox.id = 'chain391bBox'; B.appendChild(_chain391bBox);
      try { if (typeof chain391bMount === 'function') chain391bMount(_chain391bBox); } catch (e) {}
      var _asset391Box = document.createElement('div'); _asset391Box.id = 'asset391Box'; B.appendChild(_asset391Box);
      try { if (typeof asset391Mount === 'function') asset391Mount(_asset391Box); } catch (e) {}
      var _chain392aBox = document.createElement('div'); _chain392aBox.id = 'chain392aBox'; B.appendChild(_chain392aBox);
      try { if (typeof chain392aMount === 'function') chain392aMount(_chain392aBox); } catch (e) {}
      var _chain392bBox = document.createElement('div'); _chain392bBox.id = 'chain392bBox'; B.appendChild(_chain392bBox);
      try { if (typeof chain392bMount === 'function') chain392bMount(_chain392bBox); } catch (e) {}
      var _asset392Box = document.createElement('div'); _asset392Box.id = 'asset392Box'; B.appendChild(_asset392Box);
      try { if (typeof asset392Mount === 'function') asset392Mount(_asset392Box); } catch (e) {}
      var _chain394aBox = document.createElement('div'); _chain394aBox.id = 'chain394aBox'; B.appendChild(_chain394aBox);
      try { if (typeof chain394aMount === 'function') chain394aMount(_chain394aBox); } catch (e) {}
      var _chain394bBox = document.createElement('div'); _chain394bBox.id = 'chain394bBox'; B.appendChild(_chain394bBox);
      try { if (typeof chain394bMount === 'function') chain394bMount(_chain394bBox); } catch (e) {}
      var _asset394Box = document.createElement('div'); _asset394Box.id = 'asset394Box'; B.appendChild(_asset394Box);
      try { if (typeof asset394Mount === 'function') asset394Mount(_asset394Box); } catch (e) {}
      var _chain395aBox = document.createElement('div'); _chain395aBox.id = 'chain395aBox'; B.appendChild(_chain395aBox);
      try { if (typeof chain395aMount === 'function') chain395aMount(_chain395aBox); } catch (e) {}
      var _chain395bBox = document.createElement('div'); _chain395bBox.id = 'chain395bBox'; B.appendChild(_chain395bBox);
      try { if (typeof chain395bMount === 'function') chain395bMount(_chain395bBox); } catch (e) {}
      var _asset395Box = document.createElement('div'); _asset395Box.id = 'asset395Box'; B.appendChild(_asset395Box);
      try { if (typeof asset395Mount === 'function') asset395Mount(_asset395Box); } catch (e) {}
      var _chain396aBox = document.createElement('div'); _chain396aBox.id = 'chain396aBox'; B.appendChild(_chain396aBox);
      try { if (typeof chain396aMount === 'function') chain396aMount(_chain396aBox); } catch (e) {}
      var _chain396bBox = document.createElement('div'); _chain396bBox.id = 'chain396bBox'; B.appendChild(_chain396bBox);
      try { if (typeof chain396bMount === 'function') chain396bMount(_chain396bBox); } catch (e) {}
      var _asset396Box = document.createElement('div'); _asset396Box.id = 'asset396Box'; B.appendChild(_asset396Box);
      try { if (typeof asset396Mount === 'function') asset396Mount(_asset396Box); } catch (e) {}
      var _chain398aBox = document.createElement('div'); _chain398aBox.id = 'chain398aBox'; B.appendChild(_chain398aBox);
      try { if (typeof chain398aMount === 'function') chain398aMount(_chain398aBox); } catch (e) {}
      var _chain398bBox = document.createElement('div'); _chain398bBox.id = 'chain398bBox'; B.appendChild(_chain398bBox);
      try { if (typeof chain398bMount === 'function') chain398bMount(_chain398bBox); } catch (e) {}
      var _asset398Box = document.createElement('div'); _asset398Box.id = 'asset398Box'; B.appendChild(_asset398Box);
      try { if (typeof asset398Mount === 'function') asset398Mount(_asset398Box); } catch (e) {}
      var _chain399aBox = document.createElement('div'); _chain399aBox.id = 'chain399aBox'; B.appendChild(_chain399aBox);
      try { if (typeof chain399aMount === 'function') chain399aMount(_chain399aBox); } catch (e) {}
      var _chain399bBox = document.createElement('div'); _chain399bBox.id = 'chain399bBox'; B.appendChild(_chain399bBox);
      try { if (typeof chain399bMount === 'function') chain399bMount(_chain399bBox); } catch (e) {}
      var _asset399Box = document.createElement('div'); _asset399Box.id = 'asset399Box'; B.appendChild(_asset399Box);
      try { if (typeof asset399Mount === 'function') asset399Mount(_asset399Box); } catch (e) {}
      var _chain400aBox = document.createElement('div'); _chain400aBox.id = 'chain400aBox'; B.appendChild(_chain400aBox);
      try { if (typeof chain400aMount === 'function') chain400aMount(_chain400aBox); } catch (e) {}
      var _chain400bBox = document.createElement('div'); _chain400bBox.id = 'chain400bBox'; B.appendChild(_chain400bBox);
      try { if (typeof chain400bMount === 'function') chain400bMount(_chain400bBox); } catch (e) {}
      var _asset400Box = document.createElement('div'); _asset400Box.id = 'asset400Box'; B.appendChild(_asset400Box);
      try { if (typeof asset400Mount === 'function') asset400Mount(_asset400Box); } catch (e) {}
      var _chain402aBox = document.createElement('div'); _chain402aBox.id = 'chain402aBox'; B.appendChild(_chain402aBox);
      try { if (typeof chain402aMount === 'function') chain402aMount(_chain402aBox); } catch (e) {}
      var _chain402bBox = document.createElement('div'); _chain402bBox.id = 'chain402bBox'; B.appendChild(_chain402bBox);
      try { if (typeof chain402bMount === 'function') chain402bMount(_chain402bBox); } catch (e) {}
      var _asset402Box = document.createElement('div'); _asset402Box.id = 'asset402Box'; B.appendChild(_asset402Box);
      try { if (typeof asset402Mount === 'function') asset402Mount(_asset402Box); } catch (e) {}
      var _chain403aBox = document.createElement('div'); _chain403aBox.id = 'chain403aBox'; B.appendChild(_chain403aBox);
      try { if (typeof chain403aMount === 'function') chain403aMount(_chain403aBox); } catch (e) {}
      var _chain403bBox = document.createElement('div'); _chain403bBox.id = 'chain403bBox'; B.appendChild(_chain403bBox);
      try { if (typeof chain403bMount === 'function') chain403bMount(_chain403bBox); } catch (e) {}
      var _asset403Box = document.createElement('div'); _asset403Box.id = 'asset403Box'; B.appendChild(_asset403Box);
      try { if (typeof asset403Mount === 'function') asset403Mount(_asset403Box); } catch (e) {}
      var _chain404aBox = document.createElement('div'); _chain404aBox.id = 'chain404aBox'; B.appendChild(_chain404aBox);
      try { if (typeof chain404aMount === 'function') chain404aMount(_chain404aBox); } catch (e) {}
      var _chain404bBox = document.createElement('div'); _chain404bBox.id = 'chain404bBox'; B.appendChild(_chain404bBox);
      try { if (typeof chain404bMount === 'function') chain404bMount(_chain404bBox); } catch (e) {}
      var _asset404Box = document.createElement('div'); _asset404Box.id = 'asset404Box'; B.appendChild(_asset404Box);
      try { if (typeof asset404Mount === 'function') asset404Mount(_asset404Box); } catch (e) {}
      var _chain406aBox = document.createElement('div'); _chain406aBox.id = 'chain406aBox'; B.appendChild(_chain406aBox);
      try { if (typeof chain406aMount === 'function') chain406aMount(_chain406aBox); } catch (e) {}
      var _chain406bBox = document.createElement('div'); _chain406bBox.id = 'chain406bBox'; B.appendChild(_chain406bBox);
      try { if (typeof chain406bMount === 'function') chain406bMount(_chain406bBox); } catch (e) {}
      var _asset406Box = document.createElement('div'); _asset406Box.id = 'asset406Box'; B.appendChild(_asset406Box);
      try { if (typeof asset406Mount === 'function') asset406Mount(_asset406Box); } catch (e) {}
      var _chain407aBox = document.createElement('div'); _chain407aBox.id = 'chain407aBox'; B.appendChild(_chain407aBox);
      try { if (typeof chain407aMount === 'function') chain407aMount(_chain407aBox); } catch (e) {}
      var _chain407bBox = document.createElement('div'); _chain407bBox.id = 'chain407bBox'; B.appendChild(_chain407bBox);
      try { if (typeof chain407bMount === 'function') chain407bMount(_chain407bBox); } catch (e) {}
      var _asset407Box = document.createElement('div'); _asset407Box.id = 'asset407Box'; B.appendChild(_asset407Box);
      try { if (typeof asset407Mount === 'function') asset407Mount(_asset407Box); } catch (e) {}
      var _chain408aBox = document.createElement('div'); _chain408aBox.id = 'chain408aBox'; B.appendChild(_chain408aBox);
      try { if (typeof chain408aMount === 'function') chain408aMount(_chain408aBox); } catch (e) {}
      var _chain408bBox = document.createElement('div'); _chain408bBox.id = 'chain408bBox'; B.appendChild(_chain408bBox);
      try { if (typeof chain408bMount === 'function') chain408bMount(_chain408bBox); } catch (e) {}
      var _asset408Box = document.createElement('div'); _asset408Box.id = 'asset408Box'; B.appendChild(_asset408Box);
      try { if (typeof asset408Mount === 'function') asset408Mount(_asset408Box); } catch (e) {}
      var _chain410aBox = document.createElement('div'); _chain410aBox.id = 'chain410aBox'; B.appendChild(_chain410aBox);
      try { if (typeof chain410aMount === 'function') chain410aMount(_chain410aBox); } catch (e) {}
      var _chain410bBox = document.createElement('div'); _chain410bBox.id = 'chain410bBox'; B.appendChild(_chain410bBox);
      try { if (typeof chain410bMount === 'function') chain410bMount(_chain410bBox); } catch (e) {}
      var _asset410Box = document.createElement('div'); _asset410Box.id = 'asset410Box'; B.appendChild(_asset410Box);
      try { if (typeof asset410Mount === 'function') asset410Mount(_asset410Box); } catch (e) {}
      var _chain411aBox = document.createElement('div'); _chain411aBox.id = 'chain411aBox'; B.appendChild(_chain411aBox);
      try { if (typeof chain411aMount === 'function') chain411aMount(_chain411aBox); } catch (e) {}
      var _chain411bBox = document.createElement('div'); _chain411bBox.id = 'chain411bBox'; B.appendChild(_chain411bBox);
      try { if (typeof chain411bMount === 'function') chain411bMount(_chain411bBox); } catch (e) {}
      var _asset411Box = document.createElement('div'); _asset411Box.id = 'asset411Box'; B.appendChild(_asset411Box);
      try { if (typeof asset411Mount === 'function') asset411Mount(_asset411Box); } catch (e) {}
      var _chain412aBox = document.createElement('div'); _chain412aBox.id = 'chain412aBox'; B.appendChild(_chain412aBox);
      try { if (typeof chain412aMount === 'function') chain412aMount(_chain412aBox); } catch (e) {}
      var _chain412bBox = document.createElement('div'); _chain412bBox.id = 'chain412bBox'; B.appendChild(_chain412bBox);
      try { if (typeof chain412bMount === 'function') chain412bMount(_chain412bBox); } catch (e) {}
      var _asset412Box = document.createElement('div'); _asset412Box.id = 'asset412Box'; B.appendChild(_asset412Box);
      try { if (typeof asset412Mount === 'function') asset412Mount(_asset412Box); } catch (e) {}
      var _chain414aBox = document.createElement('div'); _chain414aBox.id = 'chain414aBox'; B.appendChild(_chain414aBox);
      try { if (typeof chain414aMount === 'function') chain414aMount(_chain414aBox); } catch (e) {}
      var _chain414bBox = document.createElement('div'); _chain414bBox.id = 'chain414bBox'; B.appendChild(_chain414bBox);
      try { if (typeof chain414bMount === 'function') chain414bMount(_chain414bBox); } catch (e) {}
      var _asset414Box = document.createElement('div'); _asset414Box.id = 'asset414Box'; B.appendChild(_asset414Box);
      try { if (typeof asset414Mount === 'function') asset414Mount(_asset414Box); } catch (e) {}
      var _chain415aBox = document.createElement('div'); _chain415aBox.id = 'chain415aBox'; B.appendChild(_chain415aBox);
      try { if (typeof chain415aMount === 'function') chain415aMount(_chain415aBox); } catch (e) {}
      var _chain415bBox = document.createElement('div'); _chain415bBox.id = 'chain415bBox'; B.appendChild(_chain415bBox);
      try { if (typeof chain415bMount === 'function') chain415bMount(_chain415bBox); } catch (e) {}
      var _chain416aBox = document.createElement('div'); _chain416aBox.id = 'chain416aBox'; B.appendChild(_chain416aBox);
      try { if (typeof chain416aMount === 'function') chain416aMount(_chain416aBox); } catch (e) {}
      var _chain416bBox = document.createElement('div'); _chain416bBox.id = 'chain416bBox'; B.appendChild(_chain416bBox);
      try { if (typeof chain416bMount === 'function') chain416bMount(_chain416bBox); } catch (e) {}
      var _asset415Box = document.createElement('div'); _asset415Box.id = 'asset415Box'; B.appendChild(_asset415Box);
      try { if (typeof asset415Mount === 'function') asset415Mount(_asset415Box); } catch (e) {}
      var _asset416Box = document.createElement('div'); _asset416Box.id = 'asset416Box'; B.appendChild(_asset416Box);
      try { if (typeof asset416Mount === 'function') asset416Mount(_asset416Box); } catch (e) {}
      var _chain418aBox = document.createElement('div'); _chain418aBox.id = 'chain418aBox'; B.appendChild(_chain418aBox);
      try { if (typeof chain418aMount === 'function') chain418aMount(_chain418aBox); } catch (e) {}
      var _chain418bBox = document.createElement('div'); _chain418bBox.id = 'chain418bBox'; B.appendChild(_chain418bBox);
      try { if (typeof chain418bMount === 'function') chain418bMount(_chain418bBox); } catch (e) {}
      var _asset418Box = document.createElement('div'); _asset418Box.id = 'asset418Box'; B.appendChild(_asset418Box);
      try { if (typeof asset418Mount === 'function') asset418Mount(_asset418Box); } catch (e) {}
      var _chain419aBox = document.createElement('div'); _chain419aBox.id = 'chain419aBox'; B.appendChild(_chain419aBox);
      try { if (typeof chain419aMount === 'function') chain419aMount(_chain419aBox); } catch (e) {}
      var _chain419bBox = document.createElement('div'); _chain419bBox.id = 'chain419bBox'; B.appendChild(_chain419bBox);
      try { if (typeof chain419bMount === 'function') chain419bMount(_chain419bBox); } catch (e) {}
      var _chain420aBox = document.createElement('div'); _chain420aBox.id = 'chain420aBox'; B.appendChild(_chain420aBox);
      try { if (typeof chain420aMount === 'function') chain420aMount(_chain420aBox); } catch (e) {}
      var _chain420bBox = document.createElement('div'); _chain420bBox.id = 'chain420bBox'; B.appendChild(_chain420bBox);
      try { if (typeof chain420bMount === 'function') chain420bMount(_chain420bBox); } catch (e) {}
      var _asset419Box = document.createElement('div'); _asset419Box.id = 'asset419Box'; B.appendChild(_asset419Box);
      try { if (typeof asset419Mount === 'function') asset419Mount(_asset419Box); } catch (e) {}
      var _asset420Box = document.createElement('div'); _asset420Box.id = 'asset420Box'; B.appendChild(_asset420Box);
      try { if (typeof asset420Mount === 'function') asset420Mount(_asset420Box); } catch (e) {}
      var _chain422aBox = document.createElement('div'); _chain422aBox.id = 'chain422aBox'; B.appendChild(_chain422aBox);
      try { if (typeof chain422aMount === 'function') chain422aMount(_chain422aBox); } catch (e) {}
      var _chain422bBox = document.createElement('div'); _chain422bBox.id = 'chain422bBox'; B.appendChild(_chain422bBox);
      try { if (typeof chain422bMount === 'function') chain422bMount(_chain422bBox); } catch (e) {}
      var _asset422Box = document.createElement('div'); _asset422Box.id = 'asset422Box'; B.appendChild(_asset422Box);
      try { if (typeof asset422Mount === 'function') asset422Mount(_asset422Box); } catch (e) {}
      var _chain423aBox = document.createElement('div'); _chain423aBox.id = 'chain423aBox'; B.appendChild(_chain423aBox);
      try { if (typeof chain423aMount === 'function') chain423aMount(_chain423aBox); } catch (e) {}
      var _chain423bBox = document.createElement('div'); _chain423bBox.id = 'chain423bBox'; B.appendChild(_chain423bBox);
      try { if (typeof chain423bMount === 'function') chain423bMount(_chain423bBox); } catch (e) {}
      var _asset423Box = document.createElement('div'); _asset423Box.id = 'asset423Box'; B.appendChild(_asset423Box);
      try { if (typeof asset423Mount === 'function') asset423Mount(_asset423Box); } catch (e) {}
      var _chain424aBox = document.createElement('div'); _chain424aBox.id = 'chain424aBox'; B.appendChild(_chain424aBox);
      try { if (typeof chain424aMount === 'function') chain424aMount(_chain424aBox); } catch (e) {}
      var _chain424bBox = document.createElement('div'); _chain424bBox.id = 'chain424bBox'; B.appendChild(_chain424bBox);
      try { if (typeof chain424bMount === 'function') chain424bMount(_chain424bBox); } catch (e) {}
      var _asset424Box = document.createElement('div'); _asset424Box.id = 'asset424Box'; B.appendChild(_asset424Box);
      try { if (typeof asset424Mount === 'function') asset424Mount(_asset424Box); } catch (e) {}
      var _supply426Box = document.createElement('div'); _supply426Box.id = 'supply426Box'; B.appendChild(_supply426Box);
      try { if (typeof supply426Mount === 'function') supply426Mount(_supply426Box); } catch (e) {}
      var _chain426Box = document.createElement('div'); _chain426Box.id = 'chain426Box'; B.appendChild(_chain426Box);
      try { if (typeof chain426Mount === 'function') chain426Mount(_chain426Box); } catch (e) {}
      var _asset426Box = document.createElement('div'); _asset426Box.id = 'asset426Box'; B.appendChild(_asset426Box);
      try { if (typeof asset426Mount === 'function') asset426Mount(_asset426Box); } catch (e) {}
      var _rival427Box = document.createElement('div'); _rival427Box.id = 'rival427Box'; B.appendChild(_rival427Box);
      try { if (typeof rival427Mount === 'function') rival427Mount(_rival427Box); } catch (e) {}
      var _chain427Box = document.createElement('div'); _chain427Box.id = 'chain427Box'; B.appendChild(_chain427Box);
      try { if (typeof chain427Mount === 'function') chain427Mount(_chain427Box); } catch (e) {}
      var _asset427Box = document.createElement('div'); _asset427Box.id = 'asset427Box'; B.appendChild(_asset427Box);
      try { if (typeof asset427Mount === 'function') asset427Mount(_asset427Box); } catch (e) {}
      var _offshore428Box = document.createElement('div'); _offshore428Box.id = 'offshore428Box'; B.appendChild(_offshore428Box);
      try { if (typeof offshore428Mount === 'function') offshore428Mount(_offshore428Box); } catch (e) {}
      var _chain428Box = document.createElement('div'); _chain428Box.id = 'chain428Box'; B.appendChild(_chain428Box);
      try { if (typeof chain428Mount === 'function') chain428Mount(_chain428Box); } catch (e) {}
      var _asset428Box = document.createElement('div'); _asset428Box.id = 'asset428Box'; B.appendChild(_asset428Box);
      try { if (typeof asset428Mount === 'function') asset428Mount(_asset428Box); } catch (e) {}
      var _dual430Box = document.createElement('div'); _dual430Box.id = 'dual430Box'; B.appendChild(_dual430Box);
      try { if (typeof dual430Mount === 'function') dual430Mount(_dual430Box); } catch (e) {}
      var _chain430Box = document.createElement('div'); _chain430Box.id = 'chain430Box'; B.appendChild(_chain430Box);
      try { if (typeof chain430Mount === 'function') chain430Mount(_chain430Box); } catch (e) {}
      var _asset430Box = document.createElement('div'); _asset430Box.id = 'asset430Box'; B.appendChild(_asset430Box);
      try { if (typeof asset430Mount === 'function') asset430Mount(_asset430Box); } catch (e) {}
      var _kitchen431Box = document.createElement('div'); _kitchen431Box.id = 'kitchen431Box'; B.appendChild(_kitchen431Box);
      try { if (typeof kitchen431Mount === 'function') kitchen431Mount(_kitchen431Box); } catch (e) {}
      var _chain431Box = document.createElement('div'); _chain431Box.id = 'chain431Box'; B.appendChild(_chain431Box);
      try { if (typeof chain431Mount === 'function') chain431Mount(_chain431Box); } catch (e) {}
      var _asset431Box = document.createElement('div'); _asset431Box.id = 'asset431Box'; B.appendChild(_asset431Box);
      try { if (typeof asset431Mount === 'function') asset431Mount(_asset431Box); } catch (e) {}
      var _orderbook432Box = document.createElement('div'); _orderbook432Box.id = 'orderbook432Box'; B.appendChild(_orderbook432Box);
      try { if (typeof orderbook432Mount === 'function') orderbook432Mount(_orderbook432Box); } catch (e) {}
      var _chain432Box = document.createElement('div'); _chain432Box.id = 'chain432Box'; B.appendChild(_chain432Box);
      try { if (typeof chain432Mount === 'function') chain432Mount(_chain432Box); } catch (e) {}
      var _asset432Box = document.createElement('div'); _asset432Box.id = 'asset432Box'; B.appendChild(_asset432Box);
      try { if (typeof asset432Mount === 'function') asset432Mount(_asset432Box); } catch (e) {}
      var _hq434Box = document.createElement('div'); _hq434Box.id = 'hq434Box'; B.appendChild(_hq434Box);
      try { if (typeof hq434Mount === 'function') hq434Mount(_hq434Box); } catch (e) {}
      var _chain434Box = document.createElement('div'); _chain434Box.id = 'chain434Box'; B.appendChild(_chain434Box);
      try { if (typeof chain434Mount === 'function') chain434Mount(_chain434Box); } catch (e) {}
      var _asset434Box = document.createElement('div'); _asset434Box.id = 'asset434Box'; B.appendChild(_asset434Box);
      try { if (typeof asset434Mount === 'function') asset434Mount(_asset434Box); } catch (e) {}
      var _trace435Box = document.createElement('div'); _trace435Box.id = 'trace435Box'; B.appendChild(_trace435Box);
      try { if (typeof trace435Mount === 'function') trace435Mount(_trace435Box); } catch (e) {}
      var _chain435Box = document.createElement('div'); _chain435Box.id = 'chain435Box'; B.appendChild(_chain435Box);
      try { if (typeof chain435Mount === 'function') chain435Mount(_chain435Box); } catch (e) {}
      var _asset435Box = document.createElement('div'); _asset435Box.id = 'asset435Box'; B.appendChild(_asset435Box);
      try { if (typeof asset435Mount === 'function') asset435Mount(_asset435Box); } catch (e) {}
      var _batch436Box = document.createElement('div'); _batch436Box.id = 'batch436Box'; B.appendChild(_batch436Box);
      try { if (typeof batch436Mount === 'function') batch436Mount(_batch436Box); } catch (e) {}
      var _chain436Box = document.createElement('div'); _chain436Box.id = 'chain436Box'; B.appendChild(_chain436Box);
      try { if (typeof chain436Mount === 'function') chain436Mount(_chain436Box); } catch (e) {}
      var _asset436Box = document.createElement('div'); _asset436Box.id = 'asset436Box'; B.appendChild(_asset436Box);
      try { if (typeof asset436Mount === 'function') asset436Mount(_asset436Box); } catch (e) {}
      var _labor438Box = document.createElement('div'); _labor438Box.id = 'labor438Box'; B.appendChild(_labor438Box);
      try { if (typeof labor438Mount === 'function') labor438Mount(_labor438Box); } catch (e) {}
      var _chain438Box = document.createElement('div'); _chain438Box.id = 'chain438Box'; B.appendChild(_chain438Box);
      try { if (typeof chain438Mount === 'function') chain438Mount(_chain438Box); } catch (e) {}
      var _asset438Box = document.createElement('div'); _asset438Box.id = 'asset438Box'; B.appendChild(_asset438Box);
      try { if (typeof asset438Mount === 'function') asset438Mount(_asset438Box); } catch (e) {}
      var _investors439Box = document.createElement('div'); _investors439Box.id = 'investors439Box'; B.appendChild(_investors439Box);
      try { if (typeof investors439Mount === 'function') investors439Mount(_investors439Box); } catch (e) {}
      var _chain439Box = document.createElement('div'); _chain439Box.id = 'chain439Box'; B.appendChild(_chain439Box);
      try { if (typeof chain439Mount === 'function') chain439Mount(_chain439Box); } catch (e) {}
      var _asset439Box = document.createElement('div'); _asset439Box.id = 'asset439Box'; B.appendChild(_asset439Box);
      try { if (typeof asset439Mount === 'function') asset439Mount(_asset439Box); } catch (e) {}
      var _meeting440Box = document.createElement('div'); _meeting440Box.id = 'meeting440Box'; B.appendChild(_meeting440Box);
      try { if (typeof meeting440Mount === 'function') meeting440Mount(_meeting440Box); } catch (e) {}
      var _chain440Box = document.createElement('div'); _chain440Box.id = 'chain440Box'; B.appendChild(_chain440Box);
      try { if (typeof chain440Mount === 'function') chain440Mount(_chain440Box); } catch (e) {}
      var _asset440Box = document.createElement('div'); _asset440Box.id = 'asset440Box'; B.appendChild(_asset440Box);
      try { if (typeof asset440Mount === 'function') asset440Mount(_asset440Box); } catch (e) {}
      var _stress442Box = document.createElement('div'); _stress442Box.id = 'stress442Box'; B.appendChild(_stress442Box);
      try { if (typeof stress442Mount === 'function') stress442Mount(_stress442Box); } catch (e) {}
      var _chain442Box = document.createElement('div'); _chain442Box.id = 'chain442Box'; B.appendChild(_chain442Box);
      try { if (typeof chain442Mount === 'function') chain442Mount(_chain442Box); } catch (e) {}
      var _asset442Box = document.createElement('div'); _asset442Box.id = 'asset442Box'; B.appendChild(_asset442Box);
      try { if (typeof asset442Mount === 'function') asset442Mount(_asset442Box); } catch (e) {}
      var _staff443Box = document.createElement('div'); _staff443Box.id = 'staff443Box'; B.appendChild(_staff443Box);
      try { if (typeof staff443Mount === 'function') staff443Mount(_staff443Box); } catch (e) {}
      var _chain443Box = document.createElement('div'); _chain443Box.id = 'chain443Box'; B.appendChild(_chain443Box);
      try { if (typeof chain443Mount === 'function') chain443Mount(_chain443Box); } catch (e) {}
      var _asset443Box = document.createElement('div'); _asset443Box.id = 'asset443Box'; B.appendChild(_asset443Box);
      try { if (typeof asset443Mount === 'function') asset443Mount(_asset443Box); } catch (e) {}
      var _rent444Box = document.createElement('div'); _rent444Box.id = 'rent444Box'; B.appendChild(_rent444Box);
      try { if (typeof rent444Mount === 'function') rent444Mount(_rent444Box); } catch (e) {}
      var _chain444Box = document.createElement('div'); _chain444Box.id = 'chain444Box'; B.appendChild(_chain444Box);
      try { if (typeof chain444Mount === 'function') chain444Mount(_chain444Box); } catch (e) {}
      var _asset444Box = document.createElement('div'); _asset444Box.id = 'asset444Box'; B.appendChild(_asset444Box);
      try { if (typeof asset444Mount === 'function') asset444Mount(_asset444Box); } catch (e) {}
      var _offshore446Box = document.createElement('div'); _offshore446Box.id = 'offshore446Box'; B.appendChild(_offshore446Box);
      try { if (typeof offshore446Mount === 'function') offshore446Mount(_offshore446Box); } catch (e) {}
      var _chain446Box = document.createElement('div'); _chain446Box.id = 'chain446Box'; B.appendChild(_chain446Box);
      try { if (typeof chain446Mount === 'function') chain446Mount(_chain446Box); } catch (e) {}
      var _asset446Box = document.createElement('div'); _asset446Box.id = 'asset446Box'; B.appendChild(_asset446Box);
      try { if (typeof asset446Mount === 'function') asset446Mount(_asset446Box); } catch (e) {}
      var _meeting447Box = document.createElement('div'); _meeting447Box.id = 'meeting447Box'; B.appendChild(_meeting447Box);
      try { if (typeof meeting447Mount === 'function') meeting447Mount(_meeting447Box); } catch (e) {}
      var _chain447Box = document.createElement('div'); _chain447Box.id = 'chain447Box'; B.appendChild(_chain447Box);
      try { if (typeof chain447Mount === 'function') chain447Mount(_chain447Box); } catch (e) {}
      var _asset447Box = document.createElement('div'); _asset447Box.id = 'asset447Box'; B.appendChild(_asset447Box);
      try { if (typeof asset447Mount === 'function') asset447Mount(_asset447Box); } catch (e) {}
      var _choice448Box = document.createElement('div'); _choice448Box.id = 'choice448Box'; B.appendChild(_choice448Box);
      try { if (typeof choice448Mount === 'function') choice448Mount(_choice448Box); } catch (e) {}
      var _chain448Box = document.createElement('div'); _chain448Box.id = 'chain448Box'; B.appendChild(_chain448Box);
      try { if (typeof chain448Mount === 'function') chain448Mount(_chain448Box); } catch (e) {}
      var _asset448Box = document.createElement('div'); _asset448Box.id = 'asset448Box'; B.appendChild(_asset448Box);
      try { if (typeof asset448Mount === 'function') asset448Mount(_asset448Box); } catch (e) {}
      var _labor450Box = document.createElement('div'); _labor450Box.id = 'labor450Box'; B.appendChild(_labor450Box);
      try { if (typeof labor450Mount === 'function') labor450Mount(_labor450Box); } catch (e) {}
      var _chain450Box = document.createElement('div'); _chain450Box.id = 'chain450Box'; B.appendChild(_chain450Box);
      try { if (typeof chain450Mount === 'function') chain450Mount(_chain450Box); } catch (e) {}
      var _asset450Box = document.createElement('div'); _asset450Box.id = 'asset450Box'; B.appendChild(_asset450Box);
      try { if (typeof asset450Mount === 'function') asset450Mount(_asset450Box); } catch (e) {}
      var _meeting451Box = document.createElement('div'); _meeting451Box.id = 'meeting451Box'; B.appendChild(_meeting451Box);
      try { if (typeof meeting451Mount === 'function') meeting451Mount(_meeting451Box); } catch (e) {}
      var _chain451Box = document.createElement('div'); _chain451Box.id = 'chain451Box'; B.appendChild(_chain451Box);
      try { if (typeof chain451Mount === 'function') chain451Mount(_chain451Box); } catch (e) {}
      var _asset451Box = document.createElement('div'); _asset451Box.id = 'asset451Box'; B.appendChild(_asset451Box);
      try { if (typeof asset451Mount === 'function') asset451Mount(_asset451Box); } catch (e) {}
      var _tax452Box = document.createElement('div'); _tax452Box.id = 'tax452Box'; B.appendChild(_tax452Box);
      try { if (typeof tax452Mount === 'function') tax452Mount(_tax452Box); } catch (e) {}
      var _chain452Box = document.createElement('div'); _chain452Box.id = 'chain452Box'; B.appendChild(_chain452Box);
      try { if (typeof chain452Mount === 'function') chain452Mount(_chain452Box); } catch (e) {}
      var _asset452Box = document.createElement('div'); _asset452Box.id = 'asset452Box'; B.appendChild(_asset452Box);
      try { if (typeof asset452Mount === 'function') asset452Mount(_asset452Box); } catch (e) {}
    }
  } catch (e) {}
  if (typeof kitchenMount === 'function') kitchenMount(B);
  if (typeof orderInvMount === 'function') orderInvMount(B);
  if (typeof orderReview336Mount === 'function') orderReview336Mount(B);
  if (typeof equipSafe339Mount === 'function') equipSafe339Mount(B);
  if (typeof delivery342Mount === 'function') delivery342Mount(B);
  if (typeof storeCheckout343Mount === 'function') storeCheckout343Mount(B);
  if (typeof storeCrew344Mount === 'function') storeCrew344Mount(B);
  /* v3.70 总部长页拆分第一步：所有卡挂完后页顶摆分组条。 */
  try { if (typeof hqsplit370Mount === 'function') hqsplit370Mount(B); } catch (e) {}
  mountTable('#deptTbl', {
    listName: '部门名单', data: DEPTS, layout: 'fitColumns', height: 428,
    columns: [
      { title: '部门', field: 'name', widthGrow: 1.5, formatter: c => '<span style="color:var(--gold2);vertical-align:-3px;margin-right:6px">' + ic(DICON[c.getRow().getData().id] || 'building', 15) + '</span><b style="color:#EAF2FB">' + c.getValue() + '</b>' },
      { title: '负责人', formatter: c => leadName(c.getRow().getData()), width: 86 },
      { title: '编制', field: 'hc', hozAlign: 'center', width: 62, formatter: c => c.getValue() + ' 人' },
      { title: '非人力月预算', field: 'budget', hozAlign: 'right', width: 108, formatter: c => '¥' + deptBudgetLiveWan(c.getRow().getData()) + ' 万' },
      { title: '本月已过', field: 'used', hozAlign: 'center', widthGrow: 1, formatter: c => { const v = _hqMonthElapsedPct(); return '<span style="display:inline-block;width:74px;height:6px;border-radius:3px;background:rgba(255,255,255,.12);vertical-align:middle;overflow:hidden"><i style="display:block;height:100%;width:' + v + '%;background:#53B7F5"></i></span> ' + v + '%'; } },
      { title: '效率', field: 'eff', hozAlign: 'center', width: 64, formatter: c => { const v = (typeof deptEffLive === 'function') ? deptEffLive(c.getRow().getData()) : c.getValue(); return '<b style="color:' + (v >= 92 ? '#7BC98F' : '#EAF2FB') + '">' + v + '</b>'; } },
      { title: '待审批', field: 'appr', hozAlign: 'center', width: 74, formatter: c => { const d = c.getRow().getData(); const n = (typeof APPR !== 'undefined' && APPR) ? APPR.filter(a => a.dept === d.name && a.status === '待审批').length : 0; return n ? '<b style="color:#F5C86B">' + n + ' 件</b>' : '<span style="color:var(--mut)">—</span>'; } },
      { title: '状态', width: 76, hozAlign: 'center', formatter: c => { const d = c.getRow().getData(); const warn = ((typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff) < 80; return '<span class="pill' + (warn ? ' mid' : '') + '">' + (warn ? '关注' : '正常') + '</span>'; } },
      { title: '操作', width: 92, hozAlign: 'center', formatter: () => '<button class="actBtn">进去看看 →</button>' },
    ],
  }, null, function (el, seq) { _deptTblFailed = true; });
  const _hqDecorBtn = B.querySelector('#hqDecorBtn');
  if (_hqDecorBtn) _hqDecorBtn.addEventListener('click', () => {
    if (typeof openHqDecor3D === 'function') {
      openHqDecor3D();
      /* 指挥大屏浮卡跟着楼面一起进来，关掉一起走。 */
      hqRefMountOverlay();
    } else if (typeof toastMsg === 'function') toastMsg('总部装修暂时打不开，稍后再试');
  });
  /* v4.29 总部页长：前段卡照常摆，后段经营卡默认折叠，
   * 点开再看，免一打开就排几百屏、截图与滚动都堵。 */
  try {
    var _kids = Array.prototype.slice.call(B.children || []);
    if (_kids.length > 16 && typeof document !== 'undefined') {
      var _fold = document.createElement('details');
      _fold.id = 'hqMoreCards';
      _fold.style.cssText = 'margin-top:12px';
      var _sum = document.createElement('summary');
      _sum.textContent = '更多经营卡（' + (_kids.length - 14) + ' 张，点开看）';
      _sum.style.cssText = 'cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:900;color:#FFF3D6;font-size:14px';
      _fold.appendChild(_sum);
      B.appendChild(_fold);
      _kids.slice(14).forEach(function (el) { _fold.appendChild(el); });
    }
  } catch (e) {}
  B.querySelector('#deptTbl').addEventListener('click', e => {
    if (!sheetTable) {
      if (typeof toastMsg === 'function') toastMsg(_deptTblFailed ? '部门名单打不开，稍后再试' : '稍等一下，正在打开');
      return;
    }
    const rowEl = e.target.closest('.tabulator-row');
    if (!rowEl) return;
    const rc = sheetTable.getRow(rowEl);
    if (rc) { curDept = rc.getData(); deptWorkbench(B, curDept, 0); }
  });
}
function hqOrg(B) {
  if (typeof orgEnsure === 'function') orgEnsure();
  const rest = DEPTS.filter(d => d.id !== 'ceo');
  const half = Math.ceil(rest.length / 2);
  const node = d => {
    const boss = (typeof orgReportOf === 'function') ? orgReportOf(d.id) : (d.id === 'aud' ? 'board' : 'ceo');
    const bossTxt = boss === 'ceo' ? '' : ' · 向' + ((typeof orgBossName === 'function') ? orgBossName(boss) : '董事会') + '汇报';
    const vac = (typeof _orgState === 'function' && _orgState(false) && _orgState(false).vacancies[d.id]) ? ' · 总监空缺' : '';
    const layer = (typeof orgLayerOf === 'function' && orgLayerOf(d.id) !== 3) ? ' · ' + orgLayerOf(d.id) + ' 层' : '';
    const auth = (typeof orgAuthOf === 'function' && d.id !== 'aud' && orgAuthOf(d.id) !== 50000) ? ' · 授权 ¥' + (orgAuthOf(d.id) / 10000) + ' 万' : '';
    return '<div class="orgNode" style="font-size:11.6px;padding:6px 9px">' + d.name.replace('管理中心', '中心').replace('与食品安全中心', '安全中心').replace('中心', '') + '<small>' + d.hc + ' 人' + bossTxt + vac + layer + auth + '</small></div>';
  };
  /* v4.25：持股读持股账、各城店数读按城店数账，
   * 读不到明说暂缺，不再写死 68% 与旧店数。 */
  var founderPct = null, byCityOrg = null;
  try {
    if (typeof capopsOverview === 'function') {
      var ov = capopsOverview();
      if (ov && typeof ov.founderPct === 'number' && isFinite(ov.founderPct)) founderPct = ov.founderPct;
    }
  } catch (e) {}
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.ourStoreCounts === 'function') byCityOrg = GAME.sel.ourStoreCounts();
  } catch (e) {}
  var cityTxt = function (names) {
    if (!byCityOrg) return '店数暂缺';
    var parts = names.map(function (c) {
      return isFinite(byCityOrg[c]) ? c + ' ' + Math.round(byCityOrg[c]) + ' 店' : null;
    });
    return parts.indexOf(null) >= 0 ? '店数暂缺' : parts.join(' · ');
  };
  B.innerHTML = '<div class="miniCard glass"><h4>组织架构 · ' + DEPTS.length + ' 大中心</h4><div class="orgTree">' +
    '<div class="orgNode gold">创始人 · 陈默<small>' + (founderPct == null ? '持股暂缺' : '持股 ' + (Math.round(founderPct * 10) / 10) + '%') + ' · 董事长</small></div><div class="orgLink"></div>' +
    '<div class="orgNode">CEO 办公室<small>战略 / 督办 / 董事会 · ' + ((deptById('ceo') || {}).hc || 8) + ' 人</small></div><div class="orgLink"></div>' +
    '<div class="orgRow">' + rest.slice(0, half).map(node).join('') + '</div><div style="height:8px"></div>' +
    '<div class="orgRow">' + rest.slice(half).map(node).join('') + '</div><div class="orgLink"></div>' +
    '<div class="orgRow">' + [['华南大区', cityTxt(['广州', '深圳'])], ['华东大区', cityTxt(['上海', '杭州'])], ['华北大区', cityTxt(['北京'])], ['华西大区', cityTxt(['成都'])], ['城市未分配', (function () { if (!byCityOrg) return '店数暂缺'; var tot = null; try { tot = GAME.sel.storeCount(); } catch (e) {} if (!isFinite(tot)) return '店数暂缺'; var assigned = Object.keys(byCityOrg).reduce(function (n, c) { return n + (isFinite(byCityOrg[c]) ? byCityOrg[c] : 0); }, 0); return Math.max(0, Math.round(tot - assigned)) + ' 家 · 还没分到哪座城'; })()]].map(d => '<div class="orgNode" style="font-size:12.3px;padding:7px 13px;background:rgba(123,201,143,.13);border-color:rgba(123,201,143,.45)">' + d[0] + '<small style="color:#7BC98F">' + d[1] + '</small></div>').join('') + '</div></div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">审计风控中心独立向董事会汇报；质量安全中心对门店握有停业否决权；其余中心向 CEO 办公室汇报，改过汇报线的在上面标了新上级。合并、拆分与汇报线调整在「人力资源中心 · 组织编制」里办，管理层级、授权额度、考核制度与组织重组也在那里定。</div></div>';
}
function hqApprovals(B) {
  if (typeof orgAuthTick === 'function') { try { orgAuthTick(); } catch (err) {} }
  renderAppr(B);
}
/* 打开某部门工作台的指定模块（供竞品情报「去看菜品」「去看选址」等直达按钮用；
 * openSheet 只认总览页签，工作台内模块须经 deptWorkbench 按 sp 定位）。 */
function openWorkbenchMod(deptId, sp) {
  var d = (typeof deptById === 'function') ? deptById(deptId) : null;
  if (!d || !Array.isArray(d.mods)) return false;
  var ix = -1;
  for (var i = 0; i < d.mods.length; i++) if (d.mods[i].sp === sp) { ix = i; break; }
  if (ix < 0) return false;
  curDept = d;
  if (typeof openSheet === 'function') openSheet('hq', d.name);
  curDept = d; // v2.15：twin 的 DEF['hq']='总部总览'，openSheet 经 secHQ 清零 curDept，须在此补置一次；sandbox DEF 为'部门总览'时此行无害
  var B = (typeof $ === 'function') ? $('#sheetBody') : null;
  if (B) deptWorkbench(B, d, 0, sp); // v2.13：第 3 参恒为 0（部门工作台导航），目标模块走第 4 参 sp
  return true;
}
function deptWorkbench(B, d, modIx) {
  /* RUN-6（v1.8）：工作台页眉显示本部门名，不再沿用总部总览标题；
   * 面包屑同步为「行无疆总部 › 部门名」；副标题用部门使命（一句游戏世界里的话）。 */
  $('#sheetTitle').textContent = d.name;
  $('#sheetCrumb').textContent = '行无疆总部 › ' + d.name;
  $('#sheetSub').textContent = (typeof DEPT_MISSION !== 'undefined' && DEPT_MISSION[d.id]) ? DEPT_MISSION[d.id] : (d.lead + ' · 编制 ' + d.hc + ' 人');
  const mod = d.mods[modIx] || d.mods[0];
  deptCaliberLive(d);
  if (typeof fix430DeptLive === 'function') fix430DeptLive(d);
  if (typeof fix431DeptLive === 'function') fix431DeptLive(d);
  if (typeof fix432DeptLive === 'function') fix432DeptLive(d);
  if (typeof fix434DeptLive === 'function') fix434DeptLive(d);
  const kpis = (d.id === 'fin' && typeof finKpiOverrides === 'function') ? finKpiOverrides(d)
    : (d.id === 'cs' && typeof csOpsKpis === 'function') ? csOpsKpis()
    : (d.id === 'aud' && typeof auditOpsKpis === 'function') ? auditOpsKpis() : d.kpis;
  var _effLive = null;
  try { if (typeof deptEffLive === 'function') _effLive = deptEffLive(d); } catch (e) {}
  var _budLive = deptBudgetLiveWan(d), _elapsed = _hqMonthElapsedPct();
  var _deptAppr = [];
  try {
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof APPR !== 'undefined' && Array.isArray(APPR)) {
      _deptAppr = APPR.filter(a => a && a.status === '待审批' && a.dept === d.name);
    }
  } catch (e) {}
  B.innerHTML = '<button type="button" class="actBtn blue" id="bkHub" style="margin-bottom:10px">← 返回总部总览</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="font-size:16.5px;font-weight:900;color:#FFF3D6">' + d.icon + ' ' + d.name + '</div><div style="font-size:12px;color:var(--mut);font-weight:700">负责人 ' + d.lead + ' · 编制 ' + d.hc + ' 人 · 部门效率 ' + (_effLive != null && isFinite(_effLive) ? Math.round(_effLive) : '暂缺') + '</div><div style="margin-left:auto;font-size:12px;color:var(--mut);font-weight:700">非人力月预算 ¥' + _budLive + ' 万 · ' + deptLaborTxt(d) + ' · 预算消耗暂缺 · 本月已过 ' + _elapsed + '%</div></div><div class="bar2" style="margin-top:8px"><i style="width:' + _elapsed + '%"></i></div></div>' +
    '<div class="kpiRow">' + kpis.map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v" style="font-size:19px">' + x[1] + '</div></div>').join('') + '</div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px">' + d.mods.map((m, i) => '<button type="button" class="actBtn' + (i === modIx ? '' : ' blue') + '" data-mod="' + i + '"' + (i === modIx ? ' aria-current="true"' : '') + '>' + m.t + '</button>').join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.9fr 1fr;align-items:start"><div class="miniCard glass" id="modBody"></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>📥 本部门待审批（' + _deptAppr.length + '）</h4><div id="dAppr">' + (_deptAppr.length ? _deptAppr.map(a => '<div class="kvR"><span>' + a.title + '<br><small style="color:var(--mut)">' + a.no + ' · ' + a.applicant + ' · ¥' + Math.round(a.amount || 0).toLocaleString('zh-CN') + '</small></span><button class="actBtn" data-dap="' + a.id + '">批准</button></div>').join('') : '<div class="imm-empty">暂无待审批</div>') + '</div></div>' +
    '<div class="miniCard glass"><h4>🚧 本部门项目</h4><div style="font-size:12px;font-weight:700;color:var(--mut);line-height:1.7">项目进度暂缺：本部门项目还没有逐项记进度，立项后在这里跟，不摆写死的百分比。</div></div></div></div>';
  $('#bkHub').addEventListener('click', () => { curDept = null; renderSection('hq', '总部总览'); });
  B.querySelectorAll('[data-mod]').forEach(b => b.addEventListener('click', () => deptWorkbench(B, d, +b.dataset.mod)));
  B.querySelectorAll('[data-dap]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.dap, 'approve', '部门工作台批准'); deptWorkbench(B, d, modIx); }));
  renderMod($('#modBody'), d, mod);
}
/* ================= 财务真实化（SIM V2 阶段 4）：报表只读真实账目 =================
 * 数据源优先级（逐月）：finance 月度快照（source:'live'，已定格）> 总账
 * journalDaily 逐日汇总拼月 > finance 拼凑快照（source:'stitched'，估算）>
 * V1 cashHistory 日汇总回填（只有营收/净利，明细缺失，整月标估算）> 无账目。
 * 金额一律整数分；净利口径：营收 − 食材 − 人力 − 房租 − 水电 − 其他运营 − 税费，
 * 不含贷款本金进出与开店投入（那是筹资/投资，不是当月经营损益）。
 * 拍板题 3 定案：v1.4 上线前的月份如实标「估算」，不洗白。 */
function finYmOfDay(day) {
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM._taxYm === 'function') return SIM._taxYm(day).ym; } catch (e) {}
  try { if (typeof _valYmOf === 'function') return _valYmOf(day); } catch (e) {}
  try { if (typeof gameDate === 'function') { var dt = gameDate(day); return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); } } catch (e) {}
  var d2 = new Date(2026, 4, 4 + (day - 1)); return d2.getFullYear() + '-' + String(d2.getMonth() + 1).padStart(2, '0');
}
/* byAcct 科目净额归一：总账 journalDaily 的 byAcct[科目] 是 {inC,outC} 对象
 * （ledger.js 落账形），早期/测试数据可能是有符号数；统一读成净额（分，入正出负）。 */
function finAcctNet(v) {
  if (typeof v === 'number') return v;
  if (v && typeof v === 'object') return (v.inC || 0) - (v.outC || 0);
  return 0;
}
function finMoneyState() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.money) return GAME.state.money; } catch (e) {}
  return null;
}
/* journalDaily 某月汇总（分）：{days, byAcctIn, byAcctOut}；无账目返回 null */
function finJournalMonth(ym) {
  var ms = finMoneyState(); if (!ms || !ms.journalDaily) return null;
  var days = 0, byAcct = {};
  for (var dk in ms.journalDaily) {
    if (finYmOfDay(+dk) !== ym) continue;
    var rec = ms.journalDaily[dk]; if (!rec) continue;
    days++;
    var ba = rec.byAcct || {};
    for (var a in ba) byAcct[a] = (byAcct[a] || 0) + finAcctNet(ba[a]);
  }
  if (!days) return null;
  return { days: days, byAcct: byAcct };
}
/* 总账累计营收（分）：只计营收科目 rev_store + rev_dlv，可逐分复算 */
function finTotalRevC() {
  var ms = finMoneyState(); var tot = 0, seen = false;
  if (ms && ms.journalDaily) {
    for (var dk in ms.journalDaily) {
      var ba = (ms.journalDaily[dk] || {}).byAcct || {};
      if (ba.rev_store != null) { tot += finAcctNet(ba.rev_store); seen = true; }
      if (ba.rev_dlv != null) { tot += finAcctNet(ba.rev_dlv); seen = true; }
    }
  }
  if (seen) return tot;
  if (ms && Array.isArray(ms.journal)) {
    ms.journal.forEach(function (e) { if (e && (e.acct === 'rev_store' || e.acct === 'rev_dlv')) tot += (e.amountC || 0); });
    return tot;
  }
  return 0;
}
/* 资产负债率（%）：读 finance 备考资产负债表（valBuildBS 只读现算）；读不到返回 null */
function finDebtRatio() {
  try {
    if (typeof valBuildBS !== 'function') return null;
    var bs = valBuildBS();
    if (!bs || !(bs.assetsC > 0)) return null;
    return { pct: +(bs.liabC / bs.assetsC * 100).toFixed(1), liabC: bs.liabC, assetsC: bs.assetsC, apC: bs.apApproxC };
  } catch (e) { return null; }
}
function _finRowFromSnapshot(snap, isCur) {
  var g = snap.group || {};
  var revC = g.revC || 0, foodC = g.foodC || 0, laborC = (g.laborStoreC || 0) + (g.laborHqC || 0), rentC = g.rentC || 0, utilC = g.utilC || 0, otherC = g.delivCostC || 0, taxC = g.taxPaidC || 0;
  var netC = revC - foodC - laborC - rentC - utilC - otherC - taxC;
  var p = String(snap.ym).split('-');
  return { ym: snap.ym, y: +p[0], m: +p[1], revC: revC, foodC: foodC, laborC: laborC, rentC: rentC, utilC: utilC, otherC: otherC, opsC: rentC + utilC + otherC, taxC: taxC, netC: netC, rate: revC > 0 ? +(netC / revC * 100).toFixed(1) : 0, source: snap.source === 'stitched' ? 'estimate' : 'snapshot', days: snap.days || 0, isCur: !!isCur };
}
function _finRowFromJournal(ym, jm, isCur) {
  var ba = jm.byAcct || {};
  var revC = Math.max(0, ba.rev_store || 0) + Math.max(0, ba.rev_dlv || 0);
  var _oc = function (a) { return Math.abs(ba[a] || 0); };
  var foodC = _oc('food'), laborC = _oc('labor'), rentC = _oc('rent'), utilC = _oc('util'), taxC = _oc('tax');
  var otherC = _oc('misc') + _oc('interest') + _oc('refund');
  var netC = revC - foodC - laborC - rentC - utilC - otherC - taxC;
  var p = String(ym).split('-');
  return { ym: ym, y: +p[0], m: +p[1], revC: revC, foodC: foodC, laborC: laborC, rentC: rentC, utilC: utilC, otherC: otherC, opsC: rentC + utilC + otherC, taxC: taxC, netC: netC, rate: revC > 0 ? +(netC / revC * 100).toFixed(1) : 0, source: 'journal', days: jm.days, isCur: !!isCur };
}
function _finRowFromCashHistory(ym, days) {
  var revC = 0, netC = 0;
  days.forEach(function (h) { revC += Math.round((h.rev || 0) * 100); netC += Math.round((h.profit || 0) * 100); });
  var p = String(ym).split('-');
  return { ym: ym, y: +p[0], m: +p[1], revC: revC, foodC: null, laborC: null, rentC: null, utilC: null, otherC: null, opsC: null, taxC: null, netC: netC, rate: revC > 0 ? +(netC / revC * 100).toFixed(1) : 0, source: 'estimate', days: days.length, isCur: false };
}
/* 某年 12 个月行：只返回有账目的月份 + 当月（当月无账目时 source:'empty'、金额 null） */
function finLedgerMonths(year, curYmStr) {
  var snaps = {}, stitched = {};
  try {
    var vs = (typeof vstate === 'function') ? vstate() : ((typeof GAME !== 'undefined' && GAME.state) ? GAME.state.valuation : null);
    ((vs && vs.finHistory) || []).forEach(function (s) { if (!s || !s.ym) return; if (s.source === 'stitched') stitched[s.ym] = s; else snaps[s.ym] = s; });
  } catch (e) {}
  var histByYm = {};
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) SIM.cashHistory.forEach(function (h) { if (!h || typeof h.day !== 'number') return; var ym = finYmOfDay(h.day); (histByYm[ym] = histByYm[ym] || []).push(h); });
  } catch (e) {}
  var rows = [];
  for (var m = 1; m <= 12; m++) {
    var ym = year + '-' + String(m).padStart(2, '0');
    var isCur = (ym === curYmStr);
    var row = null;
    if (snaps[ym]) row = _finRowFromSnapshot(snaps[ym], isCur);
    else {
      var jm = finJournalMonth(ym);
      if (jm) row = _finRowFromJournal(ym, jm, isCur);
      else if (stitched[ym]) { row = _finRowFromSnapshot(stitched[ym], isCur); row.source = 'estimate'; }
      else if (histByYm[ym] && histByYm[ym].length) { row = _finRowFromCashHistory(ym, histByYm[ym]); row.isCur = isCur; }
    }
    if (row) rows.push(row);
    else if (isCur) rows.push({ ym: ym, y: year, m: m, revC: null, foodC: null, laborC: null, rentC: null, utilC: null, otherC: null, opsC: null, taxC: null, netC: null, rate: 0, source: 'empty', days: 0, isCur: true });
  }
  return rows;
}
/* 日级序列（分）：优先 journalDaily（现金 = 期初 + 逐日进出累计），
 * 缺的日子用 cashHistory 的真实日汇总补；两边都没有的日子不出现（不编数）。 */
function finLedgerDailySeries(days) {
  days = [7, 15, 30, 60, 90].indexOf(+days) >= 0 ? +days : 30;
  var ms = finMoneyState();
  var curDay = 214;
  try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.time) curDay = GAME.state.time.day; else if (typeof SIM !== 'undefined' && SIM) curDay = SIM.day; } catch (e) {}
  var jd = (ms && ms.journalDaily) || null;
  var cashByDay = {};
  if (jd) {
    var bal = (typeof ms.openingC === 'number') ? ms.openingC : 0;
    var sorted = Object.keys(jd).map(Number).sort(function (a, b) { return a - b; });
    sorted.forEach(function (d) { var r = jd[d] || {}; bal += (r.inC || 0) - (r.outC || 0); cashByDay[d] = bal; });
  }
  var histByDay = {};
  try { if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) SIM.cashHistory.forEach(function (h) { if (h && typeof h.day === 'number') histByDay[h.day] = h; }); } catch (e) {}
  var out = [];
  for (var d = curDay - days; d <= curDay - 1; d++) {
    var rec = jd ? jd[d] : null;
    if (rec) {
      var ba = rec.byAcct || {};
      var revC = finAcctNet(ba.rev_store) + finAcctNet(ba.rev_dlv);
      var costC = Math.abs(finAcctNet(ba.food)) + Math.abs(finAcctNet(ba.labor)) + Math.abs(finAcctNet(ba.rent)) + Math.abs(finAcctNet(ba.util)) + Math.abs(finAcctNet(ba.tax)) + Math.abs(finAcctNet(ba.misc)) + Math.abs(finAcctNet(ba.interest)) + Math.abs(finAcctNet(ba.refund));
      out.push({ day: d, label: (typeof fmtDateShort === 'function') ? fmtDateShort(d) : (d + ''), revC: revC, profitC: revC - costC, cashC: (typeof cashByDay[d] === 'number') ? cashByDay[d] : null, source: 'journal' });
    } else if (histByDay[d]) {
      var h = histByDay[d];
      out.push({ day: d, label: (typeof fmtDateShort === 'function') ? fmtDateShort(d) : (d + ''), revC: Math.round((h.rev || 0) * 100), profitC: Math.round((h.profit || 0) * 100), cashC: Math.round((h.cash || 0) * 100), source: 'history' });
    }
  }
  return out;
}
/* 损益总览 / 成本中心共用唯一口径（RUN-5）：当月损益只读总账拼月行
 * （finLedgerMonths），整数分内营收 − 各项成本 = 净利润，逐分成立；
 * 拼月行自带的净利与这里重算的净利逐分核对，不一致返回 null（宁可空表，
 * 不可错表）。上线前估算月只有营收/净利汇总、无成本拆分时返回 partial，
 * 渲染层只列汇总数、不编成本行。 */
function finMonthPL(year, curYmStr) {
  var rows = (typeof finLedgerMonths === 'function') ? finLedgerMonths(year, curYmStr) : [];
  var cur = null;
  rows.forEach(function (r) { if (r.isCur) cur = r; });
  if (!cur || cur.revC == null || cur.netC == null) return null;
  if (cur.foodC == null) return { ym: cur.ym, y: cur.y, m: cur.m, source: cur.source, days: cur.days, partial: true, revC: cur.revC, netC: cur.netC, rate: cur.rate };
  var costRows = [
    { key: 'food', label: '食材成本', amtC: cur.foodC },
    { key: 'labor', label: '人力成本', amtC: cur.laborC },
    { key: 'rent', label: '租金物业', amtC: cur.rentC },
    { key: 'util', label: '水电燃气', amtC: cur.utilC },
    { key: 'other', label: '其他运营', amtC: cur.otherC },
    { key: 'tax', label: '税费', amtC: cur.taxC },
  ];
  var costC = 0; costRows.forEach(function (r) { costC += r.amtC || 0; });
  var netC = cur.revC - costC;
  if (netC !== cur.netC) return null;
  return { ym: cur.ym, y: cur.y, m: cur.m, source: cur.source, days: cur.days, partial: false, revC: cur.revC, rows: costRows, costC: costC, netC: netC, rate: cur.rate };
}
/* 展示用：分 → 0.1 万元（千元）取整；净利由取整后的各行相减得出，
 * 展示精度上营收 − 成本 = 净利润同样精确成立。 */
function finPLDisplay(pl) {
  if (!pl) return null;
  var u = function (c) { return Math.round((c || 0) / 100000); }; // 0.1 万元单位
  var revU = u(pl.revC);
  var netU = u(pl.netC);
  if (pl.partial) return { ym: pl.ym, source: pl.source, days: pl.days, partial: true, revU: revU, rows: [], costU: null, netU: netU, rate: pl.rate };
  var rows = pl.rows.map(function (r) { return { key: r.key, label: r.label, wanU: u(r.amtC), pct: revU > 0 ? +(u(r.amtC) / revU * 100).toFixed(1) : 0 }; });
  var costU = 0; rows.forEach(function (r) { costU += r.wanU; });
  return { ym: pl.ym, source: pl.source, days: pl.days, partial: false, revU: revU, rows: rows, costU: costU, netU: revU - costU, rate: revU > 0 ? +((revU - costU) / revU * 100).toFixed(1) : 0 };
}
/* 财务工作台 KPI（覆盖 DEPTS 静态写死值）：现金/贷款读资金现状，净利率读当月账目，
 * 应付账款读备考资产负债表；读不到的显示「—」，不编数。 */
function finKpiOverrides(d) {
  var _f = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
  var cash = null, loan = null;
  try { if (typeof GAME_CASH !== 'undefined') cash = GAME_CASH; } catch (e) {}
  try { if (typeof GAME_LOAN !== 'undefined') loan = GAME_LOAN; } catch (e) {}
  var rateTxt = '—';
  try {
    var day = (typeof GAME !== 'undefined' && GAME.state && GAME.state.time) ? GAME.state.time.day : 214;
    var ym = finYmOfDay(day);
    var rows = finLedgerMonths(+ym.split('-')[0], ym);
    var cur = null; rows.forEach(function (r) { if (r.isCur) cur = r; });
    if (cur && cur.netC != null && cur.revC > 0) rateTxt = cur.rate + '%' + (cur.source === 'estimate' ? '（估算）' : '');
  } catch (e) {}
  var dr = (typeof finDebtRatio === 'function') ? finDebtRatio() : null;
  return [
    ['现金余额', cash == null ? '—' : _f(cash)],
    ['本月净利润率', rateTxt],
    ['应付账款', (dr && dr.apC != null) ? _f(dr.apC / 100) : '—'],
    ['贷款余额', loan == null ? '—' : _f(loan)],
  ];
}
/* 财务工作台静态行处置（renderMod 通用分支渲染前调用）：
 * - 「资产负债表」行：改读备考报表算出的资产负债率；读不到删行。
 * - 「银行贷款」行：改读当前贷款余额。
 * - 「三级财务核算」的区域利润率行没有分区账目可读，删行；总部汇总行改读当月账目费用率，读不到删行。 */
function finPatchStaticRows(mod) {
  if (!mod || !Array.isArray(mod.rows)) return;
  var _f = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
  var out = [];
  mod.rows.forEach(function (r) {
    if (r[0] === '资产负债表') {
      var dr = finDebtRatio();
      if (dr) { r[1] = '资产负债率 ' + dr.pct + '%'; out.push(r); }
      return;
    }
    if (r[0] === '银行贷款') {
      try {
        if (typeof GAME_LOAN !== 'undefined') {
          var _ls2 = hqLoanSplit();
          r[1] = '贷款余额 ' + _f(GAME_LOAN) + ((!_ls2.known ||
            _ls2.dailyInt == null) ? ' · 日息暂缺'
            : ' · 台账内 ' + _f(_ls2.ledgerBal) + '（日息 ' +
              _f(_ls2.dailyInt) + '）' + (_ls2.oldBal > 0
                ? ' · 旧贷 ' + _f(_ls2.oldBal) + '利息暂缺' : ''));
        }
      } catch (e) {}
      out.push(r); return;
    }
    if (r[0] === '华南大区' || r[0] === '华东大区') return; // 无分区账目，删行
    if (r[0] === '总部汇总') {
      var done = false;
      try {
        var day = (typeof GAME !== 'undefined' && GAME.state && GAME.state.time) ? GAME.state.time.day : 214;
        var ym = finYmOfDay(day);
        var rows = finLedgerMonths(+ym.split('-')[0], ym);
        var cur = null; rows.forEach(function (x) { if (x.isCur) cur = x; });
        if (cur && cur.revC > 0 && cur.netC != null) { r[1] = '本月费用率 ' + (100 - cur.rate).toFixed(1) + '% · 营收 ' + _f(cur.revC / 100); done = true; }
      } catch (e) {}
      if (done) out.push(r);
      return;
    }
    out.push(r);
  });
  mod.rows = out;
}
/* ================= 供应链中心 · 准入索证 / 到货验收 / 中央仓盘点 =================
 * 真实连锁餐饮的进货规矩：供应商先过准入、证照在有效期内才收他的货
 * （肉类/水产/冻品另看检疫证）；货到中央仓要验收，短少、变质、证过期
 * 的部分整批或部分退货，退货金额冲掉还没付的货款、已付的退回现金；
 * 仓里每月盘点一次，账面与实盘的差要么核销、要么追查赔付，库存按
 * 实盘数改，可供天数跟着变。采购下单、账期付款仍走中央厨房那本账，
 * 这里只管准入、验收与盘点，不另起一本采购账、不重复扣钱。
 * 状态挂 GAME.state.inventory.scmOps（库存域整体随存档走，旧档没有
 * 时懒种子：证照从第一次打开这页那天起算有效期，不追溯过期、不动
 * 现金与库存，默认开局零变化）。 */
var SCMOPS_ROSTER = [
  { id: 'sup-meat', name: '白云肉联食品', cat: '肉类', inv: '五花肉（冷鲜）', certDays: 210 },
  { id: 'sup-veg', name: '江南果菜批发', cat: '蔬菜', inv: '青菜（时令）', certDays: 150 },
  { id: 'sup-sea', name: '珠江水产', cat: '水产', inv: '冻品虾仁', certDays: 90 },
  { id: 'sup-grain', name: '南方面粉集团', cat: '粮油', inv: '面粉（高筋）', certDays: 300 },
  { id: 'sup-spice', name: '粤香调味', cat: '调味', inv: '辣椒（干）', certDays: 120 },
  { id: 'sup-frozen', name: '大旺冻品', cat: '冻品', inv: '冻品虾仁', certDays: 25 },
];
var SCMOPS_PRICE = { '五花肉（冷鲜）': 17.5, '鸡蛋': 5.05, '食用油（大豆）': 9.7, '面粉（高筋）': 3.4, '大米（东北）': 3.2, '青菜（时令）': 4.5, '辣椒（干）': 18, '花椒': 32, '鸡精/调味包': 1.1, '冻品虾仁': 26 };
var SCMOPS_SHRINK = { '青菜（时令）': 0.035, '五花肉（冷鲜）': 0.02, '鸡蛋': 0.015, '冻品虾仁': 0.01, '大米（东北）': 0.006, '面粉（高筋）': 0.006, '食用油（大豆）': 0.004, '辣椒（干）': 0.008, '花椒': 0.008, '鸡精/调味包': 0.005 };
var SCMOPS_STRICT_FEE = 300;      /* 品控严格抽检一趟的人工与送检费 */
var SCMOPS_COUNT_FEE = 800;       /* 全仓盘点一趟的人工 */
var SCMOPS_INVESTIGATE_FEE = 1500;/* 差异追查（调监控、查出入库单） */
var SCMOPS_WRITEOFF_LINE = 10000; /* 盘点差异核销满这条线须老板亲手拍板 */
var SCMOPS_ACCEPT_WINDOW = 14;    /* 到货后留给验收的日子，过了默认收货 */
var SCMOPS_COUNT_GAP = 25;        /* 两次全仓盘点的最小间隔 */
/* 订单农业合作基地（v3.18 A）：与产地基地签约锁定核心食材，
 * 预付定金真扣公司现金、到期退回（提前解约扣违约金）；签约期
 * 内这味食材按锁价进每份菜的食材钱（只经 dishUnitCost 一处，
 * 进货价不另改、不双计），市价涨再多也至多省一成半，市价跌
 * 破锁价照锁价付——锁的是波动，不是只占便宜。产地遇上伤产
 * 的极端天气那天基地减产、锁价失效，缺口按市价加一成半从
 * 外面补，界面与记录都明说。状态挂 scmOps.farm（库存域随
 * 存档走，旧档没有时懒种子，format 仍为 1；没签约开局零
 * 变化，读价不落键）。 */
var SCMFARM_BASES = [
  { id: 'farm-pork', name: '清远生态养殖基地', place: '广东清远', city: '广州',
    inv: '五花肉（冷鲜）', unit: '斤', termDays: 90, deposit: 30000,
    discountPct: 8, hurt: ['storm', 'heat'] },
  { id: 'farm-veg', name: '从化时令菜合作社', place: '广东从化', city: '广州',
    inv: '青菜（时令）', unit: '斤', termDays: 60, deposit: 8000,
    discountPct: 10, hurt: ['storm', 'heat', 'cold'] },
  { id: 'farm-egg', name: '惠州蛋鸡养殖基地', place: '广东惠州', city: '深圳',
    inv: '鸡蛋', unit: '枚', termDays: 90, deposit: 12000,
    discountPct: 7, hurt: ['heat', 'cold'] },
  { id: 'farm-flour', name: '河南小麦订单基地', place: '河南', city: '北京',
    inv: '面粉（高筋）', unit: '斤', termDays: 180, deposit: 10000,
    discountPct: 6, hurt: ['storm', 'snow', 'cold'] },
  { id: 'farm-shrimp', name: '湛江对虾养殖基地', place: '广东湛江', city: '广州',
    inv: '冻品虾仁', unit: '斤', termDays: 90, deposit: 20000,
    discountPct: 7, hurt: ['storm', 'cold'] },
];
var SCMFARM_SAVE_CAP_PCT = 15;    /* 市价暴涨时锁价至多比市价省这么多 */
var SCMFARM_SHORTAGE_PCT = 15;    /* 减产日外面补货比市价贵这么多 */
var SCMFARM_PENALTY_PCT = 20;     /* 提前解约违约金占定金的比例 */
var SCMFARM_RENEW_WINDOW = 30;    /* 到期前这么多天内可以续约 */
function _scmOpsNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _scmOpsDay() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time
        && _scmOpsNum(GAME.state.time.day) != null) return Math.floor(GAME.state.time.day);
  } catch (e) {}
  return (typeof gDay === 'number' && isFinite(gDay)) ? Math.floor(gDay) : 214;
}
function _scmOpsFmtDate(day) {
  if (typeof fmtDate === 'function') return fmtDate(day);
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _scmOpsMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _scmOpsHash(s) {
  var h = 0, str = String(s || '');
  for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000;
  return h;
}
function _scmOpsFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('供应链中心', '赵天宇', text, '经营'); } catch (e) {}
}
function _scmOpsSpend(amount, why) {
  if (!(amount > 0)) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money
        && typeof GAME.mut.money.spend === 'function') {
      return GAME.mut.money.spend(Math.round(amount), why,
        { acct: 'food', bizRef: { type: 'scmOps' }, memo: why }) === true;
    }
  } catch (e) {}
  return false;
}
function _scmOpsEarn(amount, why) {
  if (!(amount > 0)) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money
        && typeof GAME.mut.money.earn === 'function') {
      return GAME.mut.money.earn(Math.round(amount), why,
        { acct: 'food', bizRef: { type: 'scmOps' }, memo: why }) === true;
    }
  } catch (e) {}
  return false;
}
/* 中央厨房那本账在场时读它（供应商名册 / 在途与到货单 / 应付）；
 * 不在场时只摆名册与证照，验收区明说还没有到货单。 */
function _scmOpsKitchen() {
  try {
    if (typeof kitchenState === 'function') {
      var st = kitchenState();
      if (st && typeof st === 'object' && !Array.isArray(st)) return st;
    }
  } catch (e) {}
  return null;
}
function _scmOpsSuppliers() {
  var st = _scmOpsKitchen();
  if (st && Array.isArray(st.suppliers) && st.suppliers.length) {
    return st.suppliers.filter(function (s) { return s && typeof s.id === 'string' && typeof s.name === 'string'; });
  }
  return SCMOPS_ROSTER.slice();
}
function scmOpsState() {
  var inv = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state) {
      if (!GAME.state.inventory || typeof GAME.state.inventory !== 'object'
          || Array.isArray(GAME.state.inventory)) {
        GAME.state.inventory = { items: null, orders: null, candidates: null };
      }
      inv = GAME.state.inventory;
    }
  } catch (e) { inv = null; }
  if (!inv) return null;
  var day = _scmOpsDay();
  var s = inv.scmOps;
  if (!s || typeof s !== 'object' || Array.isArray(s)) {
    s = { certs: {}, accepted: {}, ledger: [], pendingCount: null, lastCountDay: -9999, seedDay: day, seq: 0 };
    inv.scmOps = s;
  }
  if (!s.certs || typeof s.certs !== 'object' || Array.isArray(s.certs)) s.certs = {};
  if (!s.accepted || typeof s.accepted !== 'object' || Array.isArray(s.accepted)) s.accepted = {};
  if (!Array.isArray(s.ledger)) s.ledger = [];
  if (_scmOpsNum(s.lastCountDay) == null) s.lastCountDay = -9999;
  if (_scmOpsNum(s.seedDay) == null) s.seedDay = day;
  if (_scmOpsNum(s.seq) == null || s.seq < 0) s.seq = 0;
  s.seq = Math.min(Math.floor(s.seq), 10000000);
  /* 证照懒种子与清洗：没记过的供应商从今天起算有效期；
   * 写坏的到期日按名册默认天数重记，不凭空判过期。 */
  SCMOPS_ROSTER.forEach(function (r) {
    var c = s.certs[r.id];
    if (!c || typeof c !== 'object' || Array.isArray(c)
        || _scmOpsNum(c.expireDay) == null || c.expireDay < 0
        || c.expireDay > day + 3650) {
      s.certs[r.id] = { expireDay: day + r.certDays, renewingUntilDay: 0 };
      return;
    }
    c.expireDay = Math.floor(c.expireDay);
    if (_scmOpsNum(c.renewingUntilDay) == null || c.renewingUntilDay < 0
        || c.renewingUntilDay > day + 365) c.renewingUntilDay = 0;
    c.renewingUntilDay = Math.floor(c.renewingUntilDay);
  });
  /* 验收记录清洗封顶（v3.05 B）：只留最近 200 批，字段钳住，
   * 老记录不随进货无限涨进存档；台账每条截到 300 字。 */
  Object.keys(s.accepted).forEach(function (k) {
    var a0 = s.accepted[k];
    if (a0 && typeof a0 === 'object' && _scmOpsNum(a0.day) != null) {
      a0.day = Math.min(Math.floor(a0.day), day);
    }
  });
  var accKeys = Object.keys(s.accepted).filter(function (k) {
    var a = s.accepted[k];
    return k.length <= 64 && a && typeof a === 'object' && !Array.isArray(a)
      && _scmOpsNum(a.day) != null;
  }).sort(function (x, y) { return s.accepted[y].day - s.accepted[x].day; })
    /* 还在验收窗口里的记录一条不清（清了能重复验同一批），
     * 窗口外的只留最近 200 批。 */
    .filter(function (k, i) {
      return i < 200 || Math.min(s.accepted[k].day, day) >= day - SCMOPS_ACCEPT_WINDOW;
    });
  var accClean = {};
  accKeys.forEach(function (k) {
    var a = s.accepted[k];
    accClean[k] = {
      day: Math.min(Math.floor(a.day), day),
      mode: ['strict', 'normal', 'rejectAll'].indexOf(a.mode) >= 0 ? a.mode : 'normal',
      rejectQty: Math.max(0, Math.min(1000000,
        Math.round(_scmOpsNum(a.rejectQty) || 0))),
      rejectValue: Math.max(0, Math.min(10000000,
        Math.round(_scmOpsNum(a.rejectValue) || 0))),
      docNo: typeof a.docNo === 'string' ? a.docNo.slice(0, 32) : '',
      replacementId: typeof a.replacementId === 'string'
        ? a.replacementId.slice(0, 32) : '',
    };
  });
  s.accepted = accClean;
  s.ledger = s.ledger.filter(function (x) {
    return x && typeof x === 'object' && _scmOpsNum(x.day) != null && typeof x.text === 'string';
  }).slice(-60).map(function (x) {
    return { day: Math.floor(x.day), text: x.text.slice(0, 300) };
  });
  if (s.pendingCount != null) {
    var p = s.pendingCount;
    var bad = !p || typeof p !== 'object' || Array.isArray(p)
      || _scmOpsNum(p.day) == null || !Array.isArray(p.lines) || !p.lines.length
      || _scmOpsNum(p.totalDiffValue) == null || p.totalDiffValue < 0;
    if (!bad) {
      /* 差异行逐行对账（v3.05 B）：同一样货只留一笔（重复行
       * 处理时会双扣库存），差异量不超过账面，实盘按账面减
       * 差异重算，价值按现价重算——坏档写出天价差异不造钱。 */
      var seenInv = {}, cleanLines = [];
      p.lines.slice(0, 50).forEach(function (l) {
        if (!l || typeof l.inv !== 'string' || !l.inv || seenInv[l.inv]
            || _scmOpsNum(l.book) == null || _scmOpsNum(l.diffQty) == null
            || l.book < 0 || l.diffQty < 0) return;
        seenInv[l.inv] = true;
        var book = Math.min(l.book, 10000000);
        var diffQty = Math.round(Math.min(l.diffQty, book) * 10) / 10;
        if (!(diffQty > 0)) return;
        var price = _scmOpsUnitPrice(l.inv);
        cleanLines.push({
          inv: l.inv, book: book,
          actual: Math.round((book - diffQty) * 10) / 10,
          diffQty: diffQty,
          diffValue: price > 0
            ? Math.min(Math.max(0, Math.round(_scmOpsNum(l.diffValue) || 0)),
                Math.round(diffQty * price * 2))
            : 0,
        });
      });
      p.lines = cleanLines;
      if (!p.lines.length) bad = true;
      else {
        p.day = Math.floor(p.day);
        p.docNo = typeof p.docNo === 'string' ? p.docNo.slice(0, 32) : '';
        p.totalDiffValue = p.lines.reduce(function (n, l) { return n + l.diffValue; }, 0);
      }
    }
    if (bad) s.pendingCount = null;
  }
  /* 合作基地台账懒种子与清洗（v3.18 A）：旧档没有 farm 时补空
   * 台账，不签约不动现金、不改食材钱。写坏的合同整笔作废：
   * 基地不在名册、锁价离谱（低于常价一半是凭空便宜、高于
   * 常价两倍是凭空贵）、日子对不上都不认；定金钳到名册数，
   * 到期退不回比交进去更多的钱。合同键只落自有键，原型键
   * 写不进来。 */
  if (!s.farm || typeof s.farm !== 'object' || Array.isArray(s.farm)) {
    s.farm = { contracts: {} };
  }
  if (!s.farm.contracts || typeof s.farm.contracts !== 'object'
      || Array.isArray(s.farm.contracts)) s.farm.contracts = {};
  try { Object.setPrototypeOf(s.farm.contracts, null); } catch (e) {}
  var farmClean = {};
  try { Object.setPrototypeOf(farmClean, null); } catch (e) {}
  SCMFARM_BASES.forEach(function (b) {
    var c = s.farm.contracts[b.id];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    var basePrice = SCMOPS_PRICE[b.inv] || 0;
    if (_scmOpsNum(c.lockedPrice) == null || !(c.lockedPrice > 0)
        || (basePrice > 0 && (c.lockedPrice < basePrice * 0.5
            || c.lockedPrice > basePrice * 2))
        || _scmOpsNum(c.startDay) == null || _scmOpsNum(c.endDay) == null
        || c.endDay < c.startDay || c.endDay - c.startDay > 730
        || c.startDay > day + 365 || c.endDay > day + 730) return;
    farmClean[b.id] = {
      baseId: b.id, inv: b.inv,
      lockedPrice: Math.round(c.lockedPrice * 100) / 100,
      deposit: b.deposit, /* 定金只认名册数：改小了也不能零定金白锁价 */
      startDay: Math.floor(c.startDay), endDay: Math.floor(c.endDay),
      docNo: typeof c.docNo === 'string' ? c.docNo.slice(0, 32) : '',
      renewCount: Math.max(0, Math.min(99,
        Math.floor(_scmOpsNum(c.renewCount) || 0))),
      lastShortageDay: (_scmOpsNum(c.lastShortageDay) != null
        && c.lastShortageDay > 0 && c.lastShortageDay <= day)
        ? Math.floor(c.lastShortageDay) : 0,
    };
  });
  s.farm.contracts = farmClean;
  return s;
}
function _scmOpsLog(s, text) {
  s.ledger.push({ day: _scmOpsDay(), text: text });
  if (s.ledger.length > 60) s.ledger.splice(0, s.ledger.length - 60);
}
/* 单据号：验收单 YS / 盘点单 PD / 续证催办 ZZ，带年月日与流水，
 * 仓里、品控、财务对的都是同一张单。 */
function _scmOpsDocNo(s, prefix, day) {
  s.seq += 1;
  var dt = (typeof gameDate === 'function') ? gameDate(day)
    : new Date(2026, 4, 4 + (Math.floor(day) - 1));
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0')
    + String(dt.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(s.seq).padStart(3, '0');
}
/* 随货单据与到仓温度：送货单、检疫证复印件、发票随车到没到，
 * 冷链车到仓时温度多少，验收时逐项对。同一批货每次看都一样。 */
function _scmOpsCargoDocs(d) {
  var h = _scmOpsHash(d.id + '|docs|' + (d.supId || ''));
  var needQuarantine = ['肉类', '水产', '冻品'].indexOf(d.cat) >= 0;
  var cold = ['肉类', '水产', '冻品', '蔬菜'].indexOf(d.cat) >= 0;
  var tempC = null;
  if (cold) {
    var base = d.cat === '蔬菜' ? 6 : d.cat === '冻品' ? -16 : 2;
    tempC = Math.round((base + (h % 50) / 10 - 1) * 10) / 10;
  }
  return {
    deliveryNote: true,
    quarantineCopy: needQuarantine ? (h % 10 !== 0) : null,
    invoice: h % 5 !== 0,
    tempC: tempC,
    tempOk: tempC == null ? null
      : d.cat === '冻品' ? tempC <= -12
      : d.cat === '蔬菜' ? tempC <= 10 : tempC <= 4,
  };
}
/* 续证到期的先落账：催办后供应商跑手续，到日子新证生效一年。 */
function scmOpsTick() {
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再看。' };
  var day = _scmOpsDay(), done = [];
  _scmOpsSuppliers().forEach(function (sup) {
    var c = s.certs[sup.id];
    if (c && c.renewingUntilDay > 0 && c.renewingUntilDay <= day) {
      c.expireDay = c.renewingUntilDay + 365;
      c.renewingUntilDay = 0;
      done.push(sup.name);
      _scmOpsLog(s, sup.name + '的证照续下来了，有效期到' + _scmOpsFmtDate(c.expireDay) + '。');
      _scmOpsFeed(sup.name + '把证照续下来了，有效期到' + _scmOpsFmtDate(c.expireDay) + '，往后照常收货。');
    }
  });
  var farm = _scmFarmTick(s, day);
  return { ok: true, renewed: done, farmExpired: farm.expired,
    farmShortage: farm.shortage };
}
function _scmOpsCertView(sup, s, day) {
  var c = s.certs[sup.id] || { expireDay: day, renewingUntilDay: 0 };
  var left = c.expireDay - day;
  var status = c.renewingUntilDay > day ? '续证中'
    : left < 0 ? '已过期' : left <= 30 ? '临期' : '有效';
  var needQuarantine = ['肉类', '水产', '冻品'].indexOf(sup.cat) >= 0;
  return {
    id: sup.id, name: sup.name, cat: sup.cat || '', inv: sup.inv || '',
    certName: needQuarantine ? '食品经营许可证 · 检疫合格证' : '食品经营许可证',
    expireDay: c.expireDay, expireText: _scmOpsFmtDate(c.expireDay),
    daysLeft: left, status: status,
    renewingUntilDay: c.renewingUntilDay || 0,
    renewingText: c.renewingUntilDay > day ? _scmOpsFmtDate(c.renewingUntilDay) : '',
    canRenew: status !== '续证中' && left <= 60,
    rel: _scmOpsNum(sup.rel), qualityScore: _scmOpsNum(sup.qualityScore),
    termsDays: _scmOpsNum(sup.termsDays),
  };
}
function _scmOpsDeliveries(s, day) {
  var st = _scmOpsKitchen();
  if (!st || !st.supply || !Array.isArray(st.supply.deliveries)) return [];
  return st.supply.deliveries.filter(function (d) {
    return d && typeof d.id === 'string' && _scmOpsNum(d.qty) != null && d.qty > 0
      && _scmOpsNum(d.amount) != null && d.amount >= 0
      && _scmOpsNum(d.arriveDay) != null;
  }).map(function (d) {
    var acc = s.accepted[d.id] || null;
    return {
      id: d.id, supId: d.supId || '', supName: d.supName || '', cat: d.cat || '',
      inv: d.inv || '', qty: d.qty, amount: d.amount,
      unitPrice: _scmOpsNum(d.unitPrice) != null && d.unitPrice > 0
        ? d.unitPrice : (d.qty > 0 ? d.amount / d.qty : 0),
      arriveDay: Math.floor(d.arriveDay), arriveText: _scmOpsFmtDate(d.arriveDay),
      state: d.state || '',
      accepted: acc ? { day: acc.day, mode: acc.mode || '', rejectQty: acc.rejectQty || 0, rejectValue: acc.rejectValue || 0, docNo: acc.docNo || '' } : null,
      canAccept: d.state === '已到货' && !acc && day - d.arriveDay <= SCMOPS_ACCEPT_WINDOW,
      windowLeft: SCMOPS_ACCEPT_WINDOW - (day - Math.floor(d.arriveDay)),
      isReplacement: !!d.replOf, docs: _scmOpsCargoDocs(d),
    };
  }).sort(function (a, b) { return b.arriveDay - a.arriveDay; });
}
function scmOpsInfo() {
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再看。' };
  var day = _scmOpsDay();
  var certs = _scmOpsSuppliers().map(function (sup) { return _scmOpsCertView(sup, s, day); });
  var deliveries = _scmOpsDeliveries(s, day);
  return {
    ok: true, day: day, dateText: _scmOpsFmtDate(day),
    certs: certs,
    certWarn: certs.filter(function (c) { return c.status === '临期' || c.status === '已过期'; }).length,
    deliveries: deliveries,
    pendingAccept: deliveries.filter(function (d) { return d.canAccept; }).length,
    pendingCount: s.pendingCount ? JSON.parse(JSON.stringify(s.pendingCount)) : null,
    lastCountDay: s.lastCountDay,
    canCount: !s.pendingCount && day - s.lastCountDay >= SCMOPS_COUNT_GAP,
    nextCountText: s.pendingCount ? ''
      : (day - s.lastCountDay >= SCMOPS_COUNT_GAP ? '可以盘了'
        : _scmOpsFmtDate(s.lastCountDay + SCMOPS_COUNT_GAP) + '以后再盘'),
    farm: scmFarmInfo(s, day),
    ledger: s.ledger.slice(-8).reverse(),
    strictFee: SCMOPS_STRICT_FEE, countFee: SCMOPS_COUNT_FEE,
    investigateFee: SCMOPS_INVESTIGATE_FEE, writeoffLine: SCMOPS_WRITEOFF_LINE,
  };
}
/* 催办续证：证是供应商自己的，钱不该公司出；要留出跑手续的日子，
 * 临期前 60 天内才能催，过期了催也行，但新证下来前他的货不能收。 */
function scmOpsRenewCert(supId) {
  if (typeof supId !== 'string' || !supId) return { ok: false, reason: '先说清是哪家供应商的证要续。' };
  scmOpsTick();
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再试。' };
  var sup = null;
  _scmOpsSuppliers().forEach(function (x) { if (x.id === supId) sup = x; });
  if (!sup || !s.certs[supId]) return { ok: false, reason: '名册里没有这家供应商，证照无从催起。' };
  var day = _scmOpsDay(), c = s.certs[supId];
  if (c.renewingUntilDay > day) {
    return { ok: false, reason: sup.name + '已经在续证了，' + _scmOpsFmtDate(c.renewingUntilDay) + '新证下来，不用重复催。' };
  }
  if (c.expireDay - day > 60) {
    return { ok: false, reason: sup.name + '的证照到' + _scmOpsFmtDate(c.expireDay) + '才到期，还早，临期前两个月再催不迟。' };
  }
  c.renewingUntilDay = day + 3;
  var docNo = _scmOpsDocNo(s, 'ZZ', day);
  _scmOpsLog(s, '催办单 ' + docNo + '：采购经理王磊对接' + sup.name
    + '的业务员续证照，对方承诺' + _scmOpsFmtDate(c.renewingUntilDay)
    + '把新证复印件送到供应链中心归档。');
  _scmOpsFeed('催了' + sup.name + '续证照（催办单 ' + docNo + '），对方说'
    + _scmOpsFmtDate(c.renewingUntilDay) + '新证能下来。');
  return { ok: true, supId: supId, docNo: docNo, renewingUntilDay: c.renewingUntilDay,
    renewingText: _scmOpsFmtDate(c.renewingUntilDay) };
}
/* 下单前查证照（v3.05 B）：证过期就别下单，货到了也收不了；
 * 中央厨房下单口调用这里，续证新证下来后照常。名册外的
 * 供应商不在这里拦（下单口自有名册）。 */
function scmOpsCertBlock(supId) {
  if (typeof supId !== 'string' || !supId) return null;
  scmOpsTick();
  var s = scmOpsState();
  if (!s || !s.certs[supId]) return null;
  var day = _scmOpsDay(), c = s.certs[supId];
  if (c.expireDay >= day) return null;
  if (c.renewingUntilDay > 0 && c.renewingUntilDay <= day) return null;
  var sup = null;
  _scmOpsSuppliers().forEach(function (x) { if (x.id === supId) sup = x; });
  return { ok: false, certExpired: true,
    reason: (sup ? sup.name : '这家供应商') + '的证照'
      + _scmOpsFmtDate(c.expireDay) + '已经过期，证没续下来之前'
      + '不能向他下单——先催办续证，或改找备选供应商。' };
}
function _scmOpsInvRow(invName) {
  try {
    var items = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.inventory)
      ? GAME.state.inventory.items : null;
    if (Array.isArray(items)) {
      for (var i = 0; i < items.length; i++) {
        if (items[i] && items[i][0] === invName) return items[i];
      }
    }
  } catch (e) {}
  return null;
}
function _scmOpsParseQty(text) {
  var m = String(text == null ? '' : text).match(/[\d,]+(?:\.\d+)?/);
  return m ? parseFloat(m[0].replace(/,/g, '')) : null;
}
/* 库存真增减一处出口：中央仓库存行与菜品那边的影子库存同增同减，
 * 可供天数与状态跟着重算。返回实际增减量（扣减不扣穿零）。 */
function _scmOpsAdjustStock(invName, delta) {
  var row = _scmOpsInvRow(invName);
  if (!row || _scmOpsNum(delta) == null || delta === 0) return 0;
  var cur = _scmOpsParseQty(row[1]);
  if (cur == null) return 0;
  var suffix = String(row[1]).replace(/[\d,]+(?:\.\d+)?/, '');
  var next = Math.max(0, Math.round((cur + delta) * 10) / 10);
  var applied = Math.round((next - cur) * 10) / 10;
  if (!applied) return 0;
  row[1] = (next % 1 ? next.toLocaleString('zh-CN') : Math.round(next).toLocaleString('zh-CN')) + suffix;
  var daily = _scmOpsParseQty(row[2]);
  if (daily > 0) {
    row[3] = Math.max(0.1, Math.round(next / daily * 10) / 10);
    if (row[4] !== '补货在途') row[4] = row[3] < 2 ? '告急' : row[3] < 4 ? '偏低' : '正常';
  }
  try {
    if (applied > 0 && typeof dishStockAdd === 'function') dishStockAdd(invName, applied);
    else if (applied < 0 && typeof dishState === 'function') {
      var dst = dishState();
      if (dst && dst.stock && dst.stock[invName]
          && _scmOpsNum(dst.stock[invName].qty) != null) {
        dst.stock[invName].qty = Math.max(0,
          Math.round((dst.stock[invName].qty + applied) * 100) / 100);
      }
    }
  } catch (e) {}
  return applied;
}
function _scmOpsUnitPrice(invName) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p = dishInvUnitPrice(invName, _scmOpsDay());
      if (_scmOpsNum(p) != null && p > 0) return p;
    }
  } catch (e) {}
  return SCMOPS_PRICE[invName] || 0;
}
/* 到货验收：严格抽检花钱查出短少与变质，退货部分冲应付（已付的退
 * 现金）、库存同步扣回；常规验收不花钱，问题大的批次记供应商一笔；
 * 整批退货不留货、不留账。证照过期到货的，整批都不能收。 */
function scmOpsAcceptDelivery(deliveryId, mode) {
  if (typeof deliveryId !== 'string' || !deliveryId) return { ok: false, reason: '先说清验的是哪一批货。' };
  if (['strict', 'normal', 'rejectAll'].indexOf(mode) < 0) {
    return { ok: false, reason: '验收只有严格抽检、常规验收、整批退货三种，先选一种。' };
  }
  scmOpsTick();
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再试。' };
  var st = _scmOpsKitchen();
  if (!st || !st.supply || !Array.isArray(st.supply.deliveries)) {
    return { ok: false, reason: '中央厨房的到货单眼下读不到，这批货先别验。' };
  }
  var d = null, dupCount = 0;
  st.supply.deliveries.forEach(function (x) {
    if (x && x.id === deliveryId) { d = x; dupCount += 1; }
  });
  if (dupCount > 1) {
    return { ok: false, reason: '这批货的到货单重了号，先让仓管对清楚是哪一批再验。' };
  }
  if (!d || _scmOpsNum(d.qty) == null || !(d.qty > 0)
      || _scmOpsNum(d.amount) == null || d.amount < 0
      || _scmOpsNum(d.arriveDay) == null) {
    return { ok: false, reason: '没找到这批货的到货单，验收无从下手。' };
  }
  var day = _scmOpsDay();
  if (d.state !== '已到货') {
    return { ok: false, reason: '这批货还没到仓（' + _scmOpsFmtDate(d.arriveDay) + '到），到了再验。' };
  }
  if (s.accepted[deliveryId]) {
    return { ok: false, reason: '这批货' + _scmOpsFmtDate(s.accepted[deliveryId].day) + '已经验过了，不能重复验、重复退。' };
  }
  if (d.arriveDay > day) {
    return { ok: false, reason: '这批货' + _scmOpsFmtDate(d.arriveDay)
      + '才到仓，还没到就不能验，到了再说。' };
  }
  if (day - d.arriveDay > SCMOPS_ACCEPT_WINDOW) {
    return { ok: false, reason: '这批货' + _scmOpsFmtDate(d.arriveDay) + '就到仓了，过了验收的日子，默认已经收货，有问题走质量索赔。' };
  }
  var sup = null;
  _scmOpsSuppliers().forEach(function (x) { if (x.id === d.supId) sup = x; });
  var cert = sup ? s.certs[sup.id] : null;
  var certExpired = !!(cert && cert.expireDay < day && !(cert.renewingUntilDay > 0 && cert.renewingUntilDay <= day));
  if (!sup && mode !== 'rejectAll') {
    return { ok: false, reason: '这批货的供应商不在名册里，来路说不清，不能收货，只能整批退货。' };
  }
  if (certExpired && mode !== 'rejectAll') {
    return { ok: false, certExpired: true,
      reason: (d.supName || '这家供应商') + '的证照' + _scmOpsFmtDate(cert.expireDay)
        + '已经过期，证没续下来之前这批货不能收，只能整批退货。' };
  }
  var unit = (_scmOpsNum(d.unitPrice) != null && d.unitPrice > 0)
    ? d.unitPrice : (d.qty > 0 ? d.amount / d.qty : 0);
  var quality = sup && _scmOpsNum(sup.qualityScore) != null ? sup.qualityScore : 92;
  var docs = _scmOpsCargoDocs(d);
  var defectPct = Math.min(15, Math.max(0, (92 - quality) * 0.8)
    + (_scmOpsHash(deliveryId + '|' + (d.supId || '')) % 300) / 100
    + (docs.tempOk === false ? 4 : 0)
    + (docs.quarantineCopy === false ? 3 : 0));
  /* 到货时已检出的不合格部分（质量账里那笔）不再退第二次
   * （v3.05 B）：库存到货时就没进那部分，索赔另走质量账，
   * 验收只退新查出的部分，不双扣同一批。 */
  var alreadyDefectQty = 0;
  if (Array.isArray(st.supply.qualityCases)) {
    st.supply.qualityCases.forEach(function (qc) {
      if (qc && qc.batchId === deliveryId && _scmOpsNum(qc.qty) != null) {
        alreadyDefectQty += Math.max(0, qc.qty);
      }
    });
  }
  alreadyDefectQty = Math.min(d.qty, Math.round(alreadyDefectQty));
  var rejectQty = 0;
  if (mode === 'rejectAll') rejectQty = d.qty - alreadyDefectQty;
  else if (mode === 'strict') {
    rejectQty = Math.max(0,
      Math.min(d.qty, Math.round(d.qty * defectPct / 100)) - alreadyDefectQty);
  }
  var rejectValue = Math.min(Math.round(d.amount), Math.round(rejectQty * unit));
  /* 退货冲账：一笔只冲一处——还没付的冲应付，已付/现款的退现金。
   * 顺序守原子性（v3.05 B）：先算清冲多少退多少，退款先进账、
   * 抽检费后扣，任一步不成整笔不办、什么都不动，不先扣费
   * 再发现退款进不了账。 */
  var payable = null;
  if (Array.isArray(st.supply.payables)) {
    st.supply.payables.forEach(function (p) { if (p && p.orderId === deliveryId) payable = p; });
  }
  var refunded = 0, offset = 0;
  var payableOpen = !!(payable && payable.state !== '已付'
    && _scmOpsNum(payable.amount) != null);
  if (rejectValue > 0) {
    if (payableOpen) {
      offset = Math.min(rejectValue, Math.max(0, Math.round(payable.amount)));
      refunded = rejectValue - offset;
    } else {
      refunded = rejectValue;
    }
  }
  if (refunded > 0
      && !_scmOpsEarn(refunded, '验收退货退款 · ' + (d.supName || '') + ' ' + (d.inv || ''))) {
    return { ok: false, reason: '退货退款没能进公司账户，这批货先别验，核对清楚再办。' };
  }
  if (mode === 'strict'
      && !_scmOpsSpend(SCMOPS_STRICT_FEE, '到货严格抽检 · ' + (d.supName || '') + ' ' + (d.inv || ''))) {
    if (refunded > 0) _scmOpsSpend(refunded, '验收没办成，退货退款原路退回');
    return { ok: false, reason: '账上现金不够付严格抽检的 ' + _scmOpsMoney(SCMOPS_STRICT_FEE) + '，先常规验收或整批退货。' };
  }
  if (rejectValue > 0 && payableOpen && offset > 0) {
    payable.amount = Math.max(0, Math.round(payable.amount) - offset);
    if (payable.amount === 0) { payable.state = '已付'; payable.paidDay = day; }
    payable.note = (payable.note || '') + '（验收退货冲 ' + _scmOpsMoney(offset) + '）';
  } else if (rejectValue > 0 && !payableOpen) {
    if (sup && _scmOpsNum(sup.totalPaid) != null) sup.totalPaid = Math.max(0, sup.totalPaid - refunded);
  }
  var stockCut = rejectQty > 0 ? -_scmOpsAdjustStock(d.inv, -rejectQty) : 0;
  var strike = false;
  if (sup) {
    if (_scmOpsNum(sup.rel) != null) {
      var relDelta = mode === 'rejectAll' ? -3 : (rejectQty > 0 ? -1 : 1);
      sup.rel = Math.max(0, Math.min(100, sup.rel + relDelta));
    }
    if (mode === 'normal' && defectPct >= 8) {
      strike = true;
      if (_scmOpsNum(sup.strikes) != null) sup.strikes += 1;
      if (_scmOpsNum(sup.qualityScore) != null) {
        sup.qualityScore = Math.max(60, sup.qualityScore - 2);
      }
    }
  }
  var docNo = _scmOpsDocNo(s, 'YS', day);
  /* 退掉的货供应商要补：排一车补货两天后到仓，不再收钱；
   * 证过期整批退的先不补，等新证下来再谈；补货再不合格就只索赔。 */
  var replacement = null;
  if (rejectQty > 0 && !d.replOf && !certExpired) {
    replacement = { id: 'po-repl-' + s.seq, supId: d.supId, supName: d.supName,
      cat: d.cat, inv: d.inv, qty: rejectQty, unitPrice: unit, amount: 0,
      orderDay: day, arriveDay: day + 2, state: '在途', termsDays: 0,
      emergency: true, replOf: deliveryId };
    st.supply.deliveries.push(replacement);
  }
  var invoiceChase = !docs.invoice && mode !== 'rejectAll';
  if (invoiceChase && payable && payable.state !== '已付') {
    payable.note = (payable.note || '') + '（发票未到，已催票）';
  }
  s.accepted[deliveryId] = { day: day, mode: mode, rejectQty: rejectQty,
    rejectValue: rejectValue, docNo: docNo,
    replacementId: replacement ? replacement.id : '' };
  var docText = '验收单 ' + docNo + '（品控专员与仓管员双签）'
    + (docs.tempC != null ? '，到仓温度 ' + docs.tempC + '℃' + (docs.tempOk ? '' : '，超了冷链线') : '')
    + (docs.quarantineCopy === false ? '，检疫证复印件没随车' : '')
    + (invoiceChase ? '，发票还没到、已催供应商补票，票到齐财务才好付尾款' : '')
    + (replacement ? '；供应商承诺' + _scmOpsFmtDate(replacement.arriveDay)
        + '补一车 ' + rejectQty + ' ' + (d.inv || '') + '，不另收钱' : '')
    + '。';
  var text = mode === 'rejectAll'
    ? (d.supName || '供应商') + '这批' + (d.inv || '货') + '整批退回，'
      + (offset ? '应付冲掉 ' + _scmOpsMoney(offset) : '退回货款 ' + _scmOpsMoney(refunded)) + '，仓里不留这批货。'
    : mode === 'strict'
      ? '严格抽检' + (d.supName || '') + '的' + (d.inv || '货') + '：退掉不合格的 ' + rejectQty
        + '，' + (offset ? '应付少付 ' + _scmOpsMoney(offset) : refunded ? '退回货款 ' + _scmOpsMoney(refunded) : '没查出问题，照单收货') + '。'
      : '常规验收' + (d.supName || '') + '的' + (d.inv || '货') + '，照单入库'
        + (strike ? '，但这批成色明显不行，给供应商记了一笔。' : '。');
  text += docText;
  _scmOpsLog(s, text);
  _scmOpsFeed(text);
  return { ok: true, deliveryId: deliveryId, mode: mode, docNo: docNo,
    defectPct: Math.round(defectPct * 10) / 10,
    rejectQty: rejectQty, rejectValue: rejectValue, offset: offset, refunded: refunded,
    stockCut: stockCut, alreadyDefectQty: alreadyDefectQty,
    fee: mode === 'strict' ? SCMOPS_STRICT_FEE : 0, strike: strike,
    docs: docs, invoiceChase: invoiceChase,
    replacement: replacement ? { id: replacement.id, qty: replacement.qty,
      arriveDay: replacement.arriveDay, arriveText: _scmOpsFmtDate(replacement.arriveDay) } : null,
    text: text };
}
/* 中央仓盘点：账面数与实盘数对一遍，生鲜干耗、破损、称量差都会少。
 * 盘完先挂差异账，库存不动；处理完才按实盘改账。 */
function scmOpsStocktake() {
  scmOpsTick();
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再试。' };
  var day = _scmOpsDay();
  if (s.pendingCount) {
    return { ok: false, reason: _scmOpsFmtDate(s.pendingCount.day) + '盘出的差异还没处理完，先把那笔账结了再盘。' };
  }
  if (day - s.lastCountDay < SCMOPS_COUNT_GAP) {
    return { ok: false, reason: '上次盘点是' + _scmOpsFmtDate(s.lastCountDay) + '，隔得太近盘不出名堂，'
      + _scmOpsFmtDate(s.lastCountDay + SCMOPS_COUNT_GAP) + '以后再盘。' };
  }
  var items = null;
  try {
    items = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.inventory)
      ? GAME.state.inventory.items : null;
  } catch (e) {}
  if (!Array.isArray(items) || !items.length) {
    return { ok: false, reason: '中央仓的库存账眼下读不到，盘点无从下手。' };
  }
  var lines = [], seenInv = {};
  items.forEach(function (row) {
    if (!row || typeof row[0] !== 'string' || seenInv[row[0]]) return;
    seenInv[row[0]] = true;
    var book = _scmOpsParseQty(row[1]);
    if (book == null || !(book > 0)) return;
    var shrink = SCMOPS_SHRINK[row[0]] != null ? SCMOPS_SHRINK[row[0]] : 0.006;
    var jitter = ((_scmOpsHash(row[0] + '|' + day) % 100) / 100 - 0.5) * 0.004;
    var diffQty = Math.min(book, Math.round(book * Math.max(0, shrink + jitter) * 10) / 10);
    if (!(diffQty > 0)) return;
    lines.push({ inv: row[0], book: book, actual: Math.round((book - diffQty) * 10) / 10,
      diffQty: diffQty, diffValue: Math.round(diffQty * _scmOpsUnitPrice(row[0])) });
  });
  if (!lines.length) return { ok: false, reason: '仓里眼下没什么可盘的货。' };
  if (!_scmOpsSpend(SCMOPS_COUNT_FEE, '中央仓盘点人工')) {
    return { ok: false, reason: '账上现金不够付盘点人工 ' + _scmOpsMoney(SCMOPS_COUNT_FEE) + '，先缓一缓。' };
  }
  var total = lines.reduce(function (n, l) { return n + l.diffValue; }, 0);
  var docNo = _scmOpsDocNo(s, 'PD', day);
  var worst = lines.slice().sort(function (a, b) { return b.diffValue - a.diffValue; })[0];
  s.pendingCount = { day: day, lines: lines, totalDiffValue: total, docNo: docNo };
  var text = '盘点单 ' + docNo + '：仓管员清点、财务郑会计监盘，盲盘一遍又抽查复盘了'
    + (worst ? '差异最大的「' + worst.inv + '」' : '几样货')
    + '。账面比实盘多 ' + _scmOpsMoney(total)
    + ' 的货（生鲜干耗、破损、称量差都在里头），差异先挂账，等你定怎么处理。';
  _scmOpsLog(s, text);
  _scmOpsFeed(text);
  return { ok: true, day: day, docNo: docNo, lines: JSON.parse(JSON.stringify(lines)),
    totalDiffValue: total, fee: SCMOPS_COUNT_FEE, text: text };
}
/* 差异处理：核销是认了损耗、库存按实盘改；追查花钱查监控与出入库
 * 单，能追回四成赔付。核销金额满线须老板亲手拍板（大事门同口径），
 * 没确认一分不动、差异账原样挂着。 */
function scmOpsResolveStocktake(mode, opts) {
  if (['writeoff', 'investigate'].indexOf(mode) < 0) {
    return { ok: false, reason: '盘点差异只有核销和追查两种处理，先选一种。' };
  }
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts))) {
    return { ok: false, reason: '这件事的交代没说清，先别办。' };
  }
  opts = opts || {};
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再试。' };
  if (!s.pendingCount) return { ok: false, reason: '眼下没有挂着的盘点差异，不用处理。' };
  var p = s.pendingCount, day = _scmOpsDay();
  if (mode === 'writeoff' && p.totalDiffValue >= SCMOPS_WRITEOFF_LINE) {
    /* 先探查不记账：董事会没表决、或退居二线须老板拍板，先拦下明说，
     * 通过记录不销、累计不记；老板亲手确认后才正式过门记账。 */
    var gate = null;
    try {
      if (typeof governanceMajorExecuteGate === 'function') {
        var gateOpts = opts.founderConfirmed === true ? opts : { probe: true };
        gate = governanceMajorExecuteGate('invest', p.totalDiffValue, gateOpts,
          { boardCheck: true, boardConsume: true });
      }
    } catch (e) { gate = null; }
    if (gate && gate.ok === false) {
      if (opts.founderConfirmed === true
          && typeof governanceMajorGateRollback === 'function') {
        try { governanceMajorGateRollback(opts); } catch (e) {}
      }
      return gate;
    }
    if (opts.founderConfirmed !== true) {
      return { ok: false, needFounderConfirm: true, founderMustDecide: true,
        reason: '这次盘点差异有 ' + _scmOpsMoney(p.totalDiffValue)
          + '，核销满了要你亲手拍板的那条线。确认认下这笔损耗、库存按实盘改吗？' };
    }
  }
  var recovered = 0;
  if (mode === 'investigate') {
    /* 赔付先进账、追查费后扣（v3.05 B）：赔付进不了账整笔
     * 不办，差异原样挂着，不扣了费又清掉差异账。 */
    recovered = Math.round(p.totalDiffValue * 0.4);
    if (recovered > 0 && !_scmOpsEarn(recovered, '盘点差异赔付追回')) {
      return { ok: false, reason: '追回的赔付没能进公司账户，差异先挂着，核对清楚再办。' };
    }
    if (!_scmOpsSpend(SCMOPS_INVESTIGATE_FEE, '盘点差异追查')) {
      if (recovered > 0) _scmOpsSpend(recovered, '追查没办成，赔付原路退回');
      return { ok: false, reason: '账上现金不够付追查的 ' + _scmOpsMoney(SCMOPS_INVESTIGATE_FEE)
        + '，差异先挂着，或改走核销。' };
    }
  }
  p.lines.forEach(function (l) { _scmOpsAdjustStock(l.inv, -l.diffQty); });
  s.lastCountDay = p.day;
  s.pendingCount = null;
  var text = mode === 'writeoff'
    ? '盘点单 ' + (p.docNo || '') + '的 ' + _scmOpsMoney(p.totalDiffValue)
      + ' 差异核销了，赵天宇与郑会计双签，库存按实盘改，损耗认在账上；仓管排班表上记了一笔，下次盘点重点盯生鲜区。'
    : '盘点单 ' + (p.docNo || '') + '的差异追查完了：调了收货口监控、翻了出入库单，追回赔付 '
      + _scmOpsMoney(recovered) + '，库存按实盘改，剩下的是正常损耗。';
  _scmOpsLog(s, text);
  _scmOpsFeed(text);
  if (mode === 'writeoff' && p.totalDiffValue >= SCMOPS_WRITEOFF_LINE
      && typeof governanceMajorGateCommit === 'function') {
    try { governanceMajorGateCommit(opts); } catch (e) {}
  }
  return { ok: true, mode: mode, totalDiffValue: p.totalDiffValue,
    recovered: recovered, fee: mode === 'investigate' ? SCMOPS_INVESTIGATE_FEE : 0,
    day: day, text: text };
}
/* ================= 订单农业合作基地（v3.18 A） =================
 * 签约锁核心食材：预付定金真扣公司现金（大额进大事聚合口径，
 * 被拦一分不动），锁价按签约当天市价打折定死，签约期内每份
 * 菜的这味食材钱按锁价算——只经 dishUnitCost 一处进菜品毛利，
 * 供应商进货价不另改，同一笔便宜不算两遍。市价涨过头时至多
 * 比市价省一成半（封顶）；市价跌破锁价照锁价付，锁波动的
 * 代价明说。产地天气读城里天气那本账（DynCity.wxOfDay 按产
 * 地所在城市查），伤产的极端天气那天基地减产、锁价失效，
 * 缺口按市价加一成半从外面补。到期定金全额退回，也可提前
 * 续约（定金滚存、按续约当天市价重新锁）；提前解约扣定金
 * 两成违约金、余款退回。 */
function _scmFarmBase(baseId) {
  for (var i = 0; i < SCMFARM_BASES.length; i++) {
    if (SCMFARM_BASES[i].id === baseId) return SCMFARM_BASES[i];
  }
  return null;
}
function _scmFarmRound2(n) { return Math.round(n * 100) / 100; }
/* 读价不落键：没打开过供应链页、没签过约时这里什么都不建，
 * 开局每份菜的食材钱与从前逐分一致。 */
function _scmFarmPeekContracts() {
  try {
    var inv = (typeof GAME !== 'undefined' && GAME && GAME.state)
      ? GAME.state.inventory : null;
    var s = inv && inv.scmOps;
    var c = s && s.farm && s.farm.contracts;
    if (c && typeof c === 'object' && !Array.isArray(c)) return c;
  } catch (e) {}
  return null;
}
function _scmFarmWeather(base, day) {
  try {
    if (typeof DynCity !== 'undefined' && DynCity
        && typeof DynCity.wxOfDay === 'function') {
      var w = DynCity.wxOfDay(day, { city: base.city });
      if (w && typeof w.weather === 'string') {
        return { weather: w.weather, name: w.name || w.weather,
          hurt: base.hurt.indexOf(w.weather) >= 0 };
      }
    }
  } catch (e) {}
  return null;
}
function _scmFarmTomorrowWarn(base, day) {
  try {
    if (typeof DynCity !== 'undefined' && DynCity
        && typeof DynCity.wxOutlook === 'function') {
      var out = DynCity.wxOutlook(day + 1, { city: base.city }, 1);
      if (out && out[0] && base.hurt.indexOf(out[0].weather) >= 0) {
        return out[0].name || out[0].weather;
      }
    }
  } catch (e) {}
  return '';
}
/* 这味食材今天按什么价进菜品食材钱：没签约、合同到期或台账
 * 写坏都返回 null（照市价算）；锁价中返回锁价（省幅封顶）；
 * 减产日返回外面补货价。dishUnitCost 是唯一调用处。 */
function scmFarmPriceView(invName, day, marketPrice) {
  if (typeof invName !== 'string' || !invName) return null;
  var base = null;
  for (var i = 0; i < SCMFARM_BASES.length; i++) {
    if (SCMFARM_BASES[i].inv === invName) { base = SCMFARM_BASES[i]; break; }
  }
  if (!base) return null;
  var contracts = _scmFarmPeekContracts();
  var c = contracts ? contracts[base.id] : null;
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  var d = (_scmOpsNum(day) != null) ? Math.floor(day) : _scmOpsDay();
  var basePrice = SCMOPS_PRICE[base.inv] || 0;
  if (_scmOpsNum(c.lockedPrice) == null || !(c.lockedPrice > 0)
      || (basePrice > 0 && (c.lockedPrice < basePrice * 0.5
          || c.lockedPrice > basePrice * 2))
      || _scmOpsNum(c.startDay) == null || _scmOpsNum(c.endDay) == null
      || c.endDay < c.startDay || c.endDay - c.startDay > 730
      || d < c.startDay || d > c.endDay) return null;
  var market = (_scmOpsNum(marketPrice) != null && marketPrice > 0)
    ? marketPrice : _scmOpsUnitPrice(base.inv);
  if (!(market > 0)) return null;
  var wx = _scmFarmWeather(base, d);
  if (wx && wx.hurt) {
    return { baseId: base.id, inv: base.inv, shortage: true,
      weather: wx.weather, weatherName: wx.name,
      marketPrice: _scmFarmRound2(market),
      lockedPrice: _scmFarmRound2(c.lockedPrice),
      effPrice: _scmFarmRound2(market * (100 + SCMFARM_SHORTAGE_PCT) / 100) };
  }
  var eff = Math.max(c.lockedPrice,
    market * (100 - SCMFARM_SAVE_CAP_PCT) / 100);
  return { baseId: base.id, inv: base.inv, shortage: false,
    weather: wx ? wx.weather : '', weatherName: wx ? wx.name : '',
    marketPrice: _scmFarmRound2(market),
    lockedPrice: _scmFarmRound2(c.lockedPrice),
    effPrice: _scmFarmRound2(eff) };
}
/* 定金与续约承诺进大事聚合口径（同研发立项那道门）：近来同类
 * 加起来满线、或董事会/退居二线要拍板时先拦下，被拦零副作用；
 * 办不成凭据撤回，办成才销账。 */
function _scmFarmGate(amount, opts) {
  amount = Math.round(amount || 0);
  if (!(amount > 0)) return null;
  if (typeof governanceMajorExecuteGate === 'function') {
    try {
      var r = governanceMajorExecuteGate('invest', amount, opts,
        { boardCheck: true, boardConsume: true });
      return r && r.ok === false ? r : null;
    } catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: 'invest',
        amountYuan: amount,
        reason: '老板那边还没核对清楚，这笔定金先放一放，核对完再办。' };
    }
  }
  if (opts.founderConfirmed) return null;
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel
        && typeof GAME.sel.fdrBackstageMajorGate === 'function') {
      fn = GAME.sel.fdrBackstageMajorGate;
    }
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') {
    fn = fdr2BackstageMajorGate;
  }
  if (!fn) return null;
  var g = null;
  try { g = fn('invest', amount, undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: 'invest',
      amountYuan: amount,
      reason: '老板那边还没核对清楚，这笔定金先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: 'invest', amountYuan: amount,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '这件大事须你亲手拍板')
        + '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  return null;
}
function _scmFarmGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts || {});
    }
  } catch (e) {}
}
function _scmFarmGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts || {});
    }
  } catch (e) {}
}
function _scmFarmOpts(opts) {
  if (opts == null) return {};
  if (typeof opts !== 'object' || Array.isArray(opts)) return null;
  return opts;
}
function scmFarmSign(baseId, opts) {
  if (typeof baseId !== 'string' || !baseId) {
    return { ok: false, reason: '先说清跟哪家基地签约。' };
  }
  opts = _scmFarmOpts(opts);
  if (!opts) return { ok: false, reason: '这件事的交代没说清，先别办。' };
  var base = _scmFarmBase(baseId);
  if (!base) return { ok: false, reason: '台账里没有这家基地，签约无从下手。' };
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再试。' };
  var day = _scmOpsDay();
  var old = s.farm.contracts[base.id];
  if (old && day <= old.endDay) {
    return { ok: false, reason: base.name + '已经签着了，锁价到'
      + _scmOpsFmtDate(old.endDay) + '，不用重复签；想换价等临近到期再续约。' };
  }
  if (old) {
    return { ok: false, reason: base.name + '上一份合同'
      + _scmOpsFmtDate(old.endDay) + '已经到期，定金还没退回来。'
      + '先续约让定金滚存，或等定金退回账上再签新约。' };
  }
  var market = _scmOpsUnitPrice(base.inv);
  if (!(market > 0)) {
    return { ok: false, reason: base.inv + '今天问不到市价，锁价定不下来，先别签。' };
  }
  var locked = _scmFarmRound2(market * (100 - base.discountPct) / 100);
  var gate = _scmFarmGate(base.deposit, opts);
  if (gate) return gate;
  if (!_scmOpsSpend(base.deposit,
      '订单农业定金 · ' + base.name + '锁' + base.inv)) {
    _scmFarmGateRollback(opts);
    return { ok: false, reason: '账上现金不够交这笔定金（要 '
      + _scmOpsMoney(base.deposit) + '），先缓一缓，现金宽裕了再签。' };
  }
  var docNo = _scmOpsDocNo(s, 'HT', day);
  var contract = { baseId: base.id, inv: base.inv, lockedPrice: locked,
    deposit: base.deposit, startDay: day,
    endDay: day + base.termDays - 1, docNo: docNo,
    renewCount: 0, lastShortageDay: 0 };
  s.farm.contracts[base.id] = contract;
  _scmFarmGateCommit(opts);
  var text = '跟' + base.name + '签了订单农业合同 ' + docNo + '：'
    + base.inv + '锁价 ¥' + locked + '/' + base.unit + '（今天市价 ¥'
    + _scmFarmRound2(market) + '，便宜 ' + base.discountPct + '%），'
    + '锁到' + _scmOpsFmtDate(contract.endDay) + '；预付定金 '
    + _scmOpsMoney(base.deposit) + ' 已从公司账上付出，到期全额退回，'
    + '提前解约扣两成违约金。市价涨过头至多比市价省一成半，'
    + '市价跌破锁价也照锁价付；产地遇上伤产的天气减产那天锁价失效，'
    + '缺口按市价加一成半从外面补。';
  _scmOpsLog(s, text);
  _scmOpsFeed(text);
  return { ok: true, baseId: base.id, docNo: docNo, lockedPrice: locked,
    marketPrice: _scmFarmRound2(market), deposit: base.deposit,
    startDay: day, endDay: contract.endDay,
    endText: _scmOpsFmtDate(contract.endDay), text: text };
}
function scmFarmRenew(baseId, opts) {
  if (typeof baseId !== 'string' || !baseId) {
    return { ok: false, reason: '先说清续哪家基地的约。' };
  }
  opts = _scmFarmOpts(opts);
  if (!opts) return { ok: false, reason: '这件事的交代没说清，先别办。' };
  var base = _scmFarmBase(baseId);
  if (!base) return { ok: false, reason: '台账里没有这家基地，续约无从下手。' };
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再试。' };
  var day = _scmOpsDay();
  var c = s.farm.contracts[base.id];
  if (!c) {
    return { ok: false, reason: base.name + '还没签约，谈不上续约，先签约再说。' };
  }
  if (day < c.startDay) {
    return { ok: false, reason: base.name + '的合同还没开始，'
      + _scmOpsFmtDate(c.startDay) + '才起算，先等合同开始再谈续约。' };
  }
  if (c.endDay - day > SCMFARM_RENEW_WINDOW) {
    return { ok: false, reason: base.name + '的合同到'
      + _scmOpsFmtDate(c.endDay) + '才到期，还早，临近到期一个月内再续不迟。' };
  }
  var market = _scmOpsUnitPrice(base.inv);
  if (!(market > 0)) {
    return { ok: false, reason: base.inv + '今天问不到市价，新锁价定不下来，先别续。' };
  }
  var locked = _scmFarmRound2(market * (100 - base.discountPct) / 100);
  var gate = _scmFarmGate(c.deposit || base.deposit, opts);
  if (gate) return gate;
  var docNo = _scmOpsDocNo(s, 'HT', day);
  c.lockedPrice = locked;
  c.startDay = day; /* 续约单起算，免得续很多次后合同跨度被清洗误判 */
  c.endDay = Math.max(c.endDay, day) + base.termDays;
  c.renewCount = Math.min(99, (c.renewCount || 0) + 1);
  c.docNo = docNo;
  _scmFarmGateCommit(opts);
  var text = base.name + '的订单农业合同续上了（续约单 ' + docNo + '）：'
    + base.inv + '按今天市价 ¥' + _scmFarmRound2(market) + ' 重新锁 ¥'
    + locked + '/' + base.unit + '，锁到' + _scmOpsFmtDate(c.endDay)
    + '；原定金 ' + _scmOpsMoney(c.deposit) + ' 滚存不退不补，'
    + '到期全额退回，提前解约照扣两成违约金。';
  _scmOpsLog(s, text);
  _scmOpsFeed(text);
  return { ok: true, baseId: base.id, docNo: docNo, lockedPrice: locked,
    marketPrice: _scmFarmRound2(market), deposit: c.deposit,
    endDay: c.endDay, endText: _scmOpsFmtDate(c.endDay), text: text };
}
function scmFarmTerminate(baseId, opts) {
  if (typeof baseId !== 'string' || !baseId) {
    return { ok: false, reason: '先说清解哪家基地的约。' };
  }
  opts = _scmFarmOpts(opts);
  if (!opts) return { ok: false, reason: '这件事的交代没说清，先别办。' };
  var base = _scmFarmBase(baseId);
  if (!base) return { ok: false, reason: '台账里没有这家基地，解约无从下手。' };
  var s = scmOpsState();
  if (!s) return { ok: false, reason: '供应链的账眼下打不开，稍后再试。' };
  var day = _scmOpsDay();
  var c = s.farm.contracts[base.id];
  if (!c) {
    return { ok: false, reason: base.name + '还没签约，没什么可解的。' };
  }
  var early = day <= c.endDay;
  var penalty = early ? Math.round(c.deposit * SCMFARM_PENALTY_PCT / 100) : 0;
  var refund = Math.max(0, c.deposit - penalty);
  if (refund > 0 && !_scmOpsEarn(refund,
      '订单农业解约退定金 · ' + base.name)) {
    return { ok: false, reason: '退回的定金没能进公司账户，这约先别解，核对清楚再办。' };
  }
  delete s.farm.contracts[base.id];
  var text = early
    ? '跟' + base.name + '提前解约了：合同原本锁到'
      + _scmOpsFmtDate(c.endDay) + '，违约金扣定金两成 '
      + _scmOpsMoney(penalty) + '，余下定金 ' + _scmOpsMoney(refund)
      + ' 已退回公司账上；往后' + base.inv + '照市价进货，涨跌自己担。'
    : base.name + '的合同已经到期，定金 ' + _scmOpsMoney(refund)
      + ' 全额退回公司账上，没有违约金；往后' + base.inv + '照市价进货。';
  _scmOpsLog(s, text);
  _scmOpsFeed(text);
  return { ok: true, baseId: base.id, penalty: penalty, refund: refund,
    early: early, text: text };
}
/* 到期退定金与减产提醒：锁价到期那天之后自动失效，不等退钱；
 * 定金退不进账就挂着下次再退，不重复退。减产同一天只记一笔。 */
function _scmFarmTick(s, day) {
  var expired = [], shortage = [];
  if (!s || !s.farm || !s.farm.contracts) {
    return { expired: expired, shortage: shortage };
  }
  SCMFARM_BASES.forEach(function (base) {
    var c = s.farm.contracts[base.id];
    if (!c) return;
    if (day > c.endDay) {
      if (c.deposit > 0 && !_scmOpsEarn(c.deposit,
          '订单农业到期退定金 · ' + base.name)) return;
      delete s.farm.contracts[base.id];
      expired.push(base.id);
      var text = base.name + '的订单农业合同到期了（锁到'
        + _scmOpsFmtDate(c.endDay) + '），定金 ' + _scmOpsMoney(c.deposit)
        + ' 全额退回公司账上；想接着锁价，去供应链中心重新签约。';
      _scmOpsLog(s, text);
      _scmOpsFeed(text);
      return;
    }
    if (day < c.startDay) return;
    var wx = _scmFarmWeather(base, day);
    if (wx && wx.hurt && c.lastShortageDay !== day) {
      c.lastShortageDay = day;
      shortage.push(base.id);
      var market = _scmOpsUnitPrice(base.inv);
      var stext = base.place + '今天' + wx.name + '，' + base.name
        + '减产，' + base.inv + '的锁价 ¥' + c.lockedPrice + '/'
        + base.unit + ' 今天失效，缺口从外面按市价加一成半补'
        + (market > 0 ? '（市价 ¥' + _scmFarmRound2(market) + '，补货 ¥'
          + _scmFarmRound2(market * (100 + SCMFARM_SHORTAGE_PCT) / 100)
          + '/' + base.unit + '）' : '')
        + '，今天这味食材的钱会贵一截；天气过去锁价照常。';
      _scmOpsLog(s, stext);
      _scmOpsFeed(stext);
    }
  });
  return { expired: expired, shortage: shortage };
}
function scmFarmInfo(s, day) {
  var rows = SCMFARM_BASES.map(function (base) {
    var c = s.farm.contracts[base.id] || null;
    var market = _scmOpsUnitPrice(base.inv);
    var offerLocked = market > 0
      ? _scmFarmRound2(market * (100 - base.discountPct) / 100) : 0;
    var view = c ? scmFarmPriceView(base.inv, day, market) : null;
    var wx = _scmFarmWeather(base, day);
    var warnName = c && day <= c.endDay
      ? _scmFarmTomorrowWarn(base, day) : '';
    var state = !c ? '未签约'
      : day > c.endDay ? '到期等退定金'
      : view && view.shortage ? '基地减产'
      : c.endDay - day <= SCMFARM_RENEW_WINDOW ? '临近到期' : '锁价中';
    var note;
    if (!c) {
      note = '签约交定金 ' + _scmOpsMoney(base.deposit) + '，'
        + base.inv + '按签约当天市价便宜 ' + base.discountPct
        + '% 锁 ' + base.termDays + ' 天；到期定金全额退回，'
        + '提前解约扣两成违约金。市价跌破锁价也照锁价付，'
        + '产地遇上伤产的天气减产那天锁价失效、补货贵一成半。';
    } else if (state === '到期等退定金') {
      note = '合同锁到' + _scmOpsFmtDate(c.endDay) + '已经到期，锁价不再算数，'
        + '定金 ' + _scmOpsMoney(c.deposit) + ' 等着退回账上；'
        + '也可以续约让定金滚存、按今天市价重新锁。';
    } else if (state === '基地减产') {
      note = base.place + '今天' + (view.weatherName || '天气恶劣') + '，基地减产，'
        + '锁价 ¥' + c.lockedPrice + '/' + base.unit + ' 今天失效，'
        + '缺口按市价加一成半补（¥' + view.effPrice + '/' + base.unit
        + '），今天这味食材的钱贵一截；天气过去锁价照常。';
    } else if (view && view.effPrice > view.marketPrice) {
      note = '市价已经跌到锁价下面，今天照锁价 ¥' + view.effPrice + '/'
        + base.unit + ' 付，比市价贵——锁波动就是涨跌都锁。'
        + '锁到' + _scmOpsFmtDate(c.endDay) + '，定金 '
        + _scmOpsMoney(c.deposit) + ' 押在基地。';
    } else if (view) {
      note = '今天按 ¥' + view.effPrice + '/' + base.unit + ' 算食材钱，'
        + '市价 ¥' + view.marketPrice + '，锁价省着；锁到'
        + _scmOpsFmtDate(c.endDay) + '，定金 ' + _scmOpsMoney(c.deposit)
        + ' 押在基地，到期全额退回。';
    } else {
      note = '合同锁到' + _scmOpsFmtDate(c.endDay) + '，定金 '
        + _scmOpsMoney(c.deposit) + ' 押在基地。';
    }
    if (warnName && state !== '基地减产') {
      note += '提醒：明天' + base.place + '预报' + warnName
        + '，基地可能减产，锁价那天会失效、补货贵一成半，提前备点货。';
    }
    return {
      id: base.id, name: base.name, place: base.place, inv: base.inv,
      unit: base.unit, termDays: base.termDays, deposit: base.deposit,
      discountPct: base.discountPct, state: state, note: note,
      marketPrice: _scmFarmRound2(market), offerLockedPrice: offerLocked,
      lockedPrice: c ? c.lockedPrice : null,
      effPrice: view ? view.effPrice : null,
      shortage: !!(view && view.shortage),
      weatherName: wx ? wx.name : '',
      weatherText: wx ? base.place + '今天' + wx.name
        : base.place + '的天气眼下读不到，锁价照常算',
      tomorrowWarn: warnName,
      startDay: c ? c.startDay : null, endDay: c ? c.endDay : null,
      endText: c ? _scmOpsFmtDate(c.endDay) : '',
      docNo: c ? c.docNo : '', renewCount: c ? c.renewCount : 0,
      heldDeposit: c ? c.deposit : 0,
      penalty: c && day <= c.endDay
        ? Math.round(c.deposit * SCMFARM_PENALTY_PCT / 100) : 0,
      canSign: !c,
      canRenew: !!c && c.endDay - day <= SCMFARM_RENEW_WINDOW,
      canTerminate: !!c,
    };
  });
  return { rows: rows,
    signed: rows.filter(function (r) { return r.state !== '未签约'; }).length,
    shortage: rows.filter(function (r) { return r.shortage; }).length,
    depositHeld: rows.reduce(function (n, r) {
      return n + (r.heldDeposit || 0);
    }, 0) };
}
function _scmOpsEsc(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function scmOpsHTML(info) {
  info = info && info.ok ? info : scmOpsInfo();
  if (!info.ok) return '<h4>供应商管理</h4><div style="font-size:12px;color:var(--mut);font-weight:700">'
    + _scmOpsEsc(info.reason) + '</div>';
  var certRows = info.certs.map(function (c) {
    var pill = c.status === '已过期' ? ' warn' : (c.status === '临期' || c.status === '续证中') ? ' mid' : '';
    var tail = c.status === '续证中' ? '新证' + c.renewingText + '下来，下来前他的货先别收'
      : c.status === '已过期' ? '过期了，他的货不能收，到了也只能整批退'
      : c.daysLeft <= 7 ? '只剩 ' + c.daysLeft + ' 天，赶紧催续证'
      : c.status === '临期' ? '有效期到' + c.expireText + '，该催续证了'
      : '有效期到' + c.expireText;
    return '<div class="kvR"><span>' + _scmOpsEsc(c.name) + '（' + _scmOpsEsc(c.cat) + '）<br><small style="color:var(--mut)">'
      + _scmOpsEsc(c.certName) + ' · ' + tail + '</small></span>'
      + '<span style="display:flex;gap:6px;align-items:center"><span class="pill' + pill + '">' + c.status + '</span>'
      + (c.canRenew ? '<button class="actBtn" data-scmops-renew="' + _scmOpsEsc(c.id) + '">催办续证</button>' : '')
      + '</span></div>';
  }).join('');
  var dlv = info.deliveries.filter(function (d) { return d.state === '已到货' || d.state === '在途'; }).slice(0, 6);
  var dlvRows = dlv.length ? dlv.map(function (d) {
    var right;
    if (d.accepted) right = '<span style="color:#7BC98F;font-size:12px;font-weight:800">已验收'
      + (d.accepted.rejectValue ? ' · 退货 ' + _scmOpsMoney(d.accepted.rejectValue) : '') + '</span>';
    else if (d.canAccept) right = '<span style="display:flex;gap:5px;flex-wrap:wrap">'
      + '<button class="actBtn" data-scmops-accept="' + _scmOpsEsc(d.id) + ':strict">严格抽检 ' + _scmOpsMoney(info.strictFee) + '</button>'
      + '<button class="actBtn blue" data-scmops-accept="' + _scmOpsEsc(d.id) + ':normal">常规验收</button>'
      + '<button class="actBtn red" data-scmops-accept="' + _scmOpsEsc(d.id) + ':rejectAll">整批退货</button></span>';
    else right = '<span class="pill mid">' + (d.state === '在途' ? d.arriveText + '到仓' : '过了验收的日子') + '</span>';
    var docBits = ['送货单已到'];
    if (d.docs && d.docs.quarantineCopy != null) docBits.push(d.docs.quarantineCopy ? '检疫证复印件已到' : '检疫证复印件没随车');
    if (d.docs) docBits.push(d.docs.invoice ? '发票已到' : '发票未到');
    if (d.docs && d.docs.tempC != null) docBits.push('到仓 ' + d.docs.tempC + '℃' + (d.docs.tempOk ? '' : '（超冷链线）'));
    if (d.canAccept) docBits.push('验收还剩 ' + Math.max(0, d.windowLeft) + ' 天');
    return '<div class="kvR"><span>' + _scmOpsEsc(d.supName) + ' · ' + _scmOpsEsc(d.inv) + ' ×' + d.qty
      + (d.isReplacement ? '（退货补货，不另收钱）' : '')
      + '<br><small style="color:var(--mut)">货款 ' + _scmOpsMoney(d.amount) + ' · ' + d.arriveText + '到仓 · '
      + docBits.join(' · ') + '</small></span>'
      + right + '</div>';
  }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有等着验收的货。去中央厨房下单，货到仓后在这里验收，短少变质的退掉、冲掉货款。</div>';
  var countBox;
  if (info.pendingCount) {
    var p = info.pendingCount;
    countBox = '<div class="kvR"><span>盘点单 ' + _scmOpsEsc(p.docNo || '') + ' · '
      + _scmOpsFmtDate(p.day) + '盘点差异<br><small style="color:var(--mut)">'
      + p.lines.map(function (l) { return _scmOpsEsc(l.inv) + ' 少 ' + l.diffQty; }).join('、')
      + '</small></span><b>' + _scmOpsMoney(p.totalDiffValue) + '</b></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'
      + '<button class="actBtn" data-scmops-resolve="writeoff">核销差异，库存按实盘改</button>'
      + '<button class="actBtn blue" data-scmops-resolve="investigate">追查差异 ' + _scmOpsMoney(info.investigateFee) + '，追回赔付</button></div>';
  } else {
    countBox = '<div class="kvR"><span>中央仓盘点<br><small style="color:var(--mut)">账面与实盘对一遍，干耗破损的差要处理，库存按实盘改</small></span>'
      + (info.canCount
        ? '<button class="actBtn" data-scmops-count="1">盘点全仓 ' + _scmOpsMoney(info.countFee) + '</button>'
        : '<span class="pill mid">' + _scmOpsEsc(info.nextCountText) + '</span>')
      + '</div>';
  }
  var farmRows = (info.farm && info.farm.rows ? info.farm.rows : []).map(function (r) {
    var pill = r.shortage ? ' warn'
      : (r.state === '临近到期' || r.state === '到期等退定金') ? ' mid' : '';
    var priceLine = r.state === '未签约'
      ? '今天市价 ¥' + r.marketPrice + '/' + r.unit + '，今天签能锁 ¥'
        + r.offerLockedPrice + '/' + r.unit
      : '锁价 ¥' + r.lockedPrice + '/' + r.unit + ' · 今天市价 ¥'
        + r.marketPrice + '/' + r.unit
        + (r.effPrice != null ? ' · 今天按 ¥' + r.effPrice + '/' + r.unit + ' 算' : '')
        + ' · 锁到' + r.endText;
    var btns = '';
    if (r.canSign) {
      btns += '<button class="actBtn blue" data-scmfarm-sign="' + _scmOpsEsc(r.id)
        + '">签约交定金 ' + _scmOpsMoney(r.deposit) + '</button>';
    }
    if (r.canRenew) {
      btns += '<button class="actBtn blue" data-scmfarm-renew="' + _scmOpsEsc(r.id)
        + '">续约重新锁价</button>';
    }
    if (r.canTerminate) {
      btns += '<button class="actBtn red" data-scmfarm-terminate="' + _scmOpsEsc(r.id)
        + '" data-scmfarm-penalty="' + r.penalty + '">解约'
        + (r.penalty ? '（违约金 ' + _scmOpsMoney(r.penalty) + '）' : '（退定金）')
        + '</button>';
    }
    return '<div class="kvR"><span>' + _scmOpsEsc(r.name) + '（'
      + _scmOpsEsc(r.place) + '）· ' + _scmOpsEsc(r.inv)
      + '<br><small style="color:var(--mut)">' + _scmOpsEsc(priceLine)
      + ' · ' + _scmOpsEsc(r.weatherText) + '<br>' + _scmOpsEsc(r.note)
      + '</small></span>'
      + '<span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end">'
      + '<span class="pill' + pill + '">' + r.state + '</span>' + btns
      + '</span></div>';
  }).join('');
  var farmHead = '<h4 style="margin-top:14px">订单农业合作基地'
    + (info.farm && info.farm.signed
      ? '（签着 ' + info.farm.signed + ' 家，定金押着 '
        + _scmOpsMoney(info.farm.depositHeld) + '）' : '')
    + (info.farm && info.farm.shortage
      ? '（' + info.farm.shortage + ' 家今天减产）' : '') + '</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:8px">'
    + '跟产地基地签约锁核心食材：定金先交、到期退回，签约期内这味食材照锁价进每份菜的食材钱，'
    + '市价涨跌都不跟着动（涨过头至多比市价省一成半，跌破锁价也照锁价付）。'
    + '产地遇上伤产的天气减产那天锁价失效，缺口按市价加一成半从外面补。</div>'
    + farmRows;
  var logRows = info.ledger.length ? info.ledger.map(function (x) {
    return '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.07)">'
      + _scmOpsFmtDate(x.day) + ' · ' + _scmOpsEsc(x.text) + '</div>';
  }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有验收与盘点的记录。</div>';
  return '<h4>供应商管理</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:8px">'
    + info.dateText + ' · 中央仓收货口：采购经理王磊对接供应商，品控专员与仓管员双签验收，财务郑会计监盘。'
    + '证照在有效期内才收他的货；货到仓对送货单、检疫证、发票与温度，短少变质的退掉冲货款、供应商补货；仓里定期盘点，差异要处理。</div>'
    + '<h4 style="margin-top:10px">准入证照' + (info.certWarn ? '（' + info.certWarn + ' 家要盯紧）' : '') + '</h4>' + certRows
    + '<h4 style="margin-top:14px">到货验收' + (info.pendingAccept ? '（' + info.pendingAccept + ' 批等着验）' : '') + '</h4>' + dlvRows
    + '<h4 style="margin-top:14px">中央仓盘点</h4>' + countBox
    + farmHead
    + '<div id="scmOpsMsg" style="font-size:12.5px;font-weight:800;margin-top:10px"></div>'
    + '<h4 style="margin-top:14px">最近的记录</h4>' + logRows;
}
function scmOpsBind(el, redraw) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  var msg = function (r) {
    var m = el.querySelector('#scmOpsMsg');
    if (m && r && r.ok === false) m.textContent = r.reason || '这件事暂时办不了。';
    return !(r && r.ok === false);
  };
  var retry = function (fn) {
    var r = fn(null);
    if (r && r.ok === false && r.needFounderConfirm
        && typeof window !== 'undefined' && window
        && typeof window.confirm === 'function'
        && window.confirm(r.reason)) r = fn({ founderConfirmed: true });
    return r;
  };
  el.querySelectorAll('[data-scmops-renew]').forEach(function (b) {
    b.addEventListener('click', function () { if (msg(scmOpsRenewCert(b.dataset.scmopsRenew))) redraw(); });
  });
  el.querySelectorAll('[data-scmops-accept]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.dataset.scmopsAccept || '').split(':');
      if (msg(scmOpsAcceptDelivery(parts[0], parts[1]))) redraw();
    });
  });
  el.querySelectorAll('[data-scmops-count]').forEach(function (b) {
    b.addEventListener('click', function () { if (msg(scmOpsStocktake())) redraw(); });
  });
  el.querySelectorAll('[data-scmops-resolve]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (msg(retry(function (o) { return scmOpsResolveStocktake(b.dataset.scmopsResolve, o); }))) redraw();
    });
  });
  el.querySelectorAll('[data-scmfarm-sign]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (msg(retry(function (o) { return scmFarmSign(b.dataset.scmfarmSign, o); }))) redraw();
    });
  });
  el.querySelectorAll('[data-scmfarm-renew]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (msg(retry(function (o) { return scmFarmRenew(b.dataset.scmfarmRenew, o); }))) redraw();
    });
  });
  el.querySelectorAll('[data-scmfarm-terminate]').forEach(function (b) {
    b.addEventListener('click', function () {
      var penalty = Math.round(+b.dataset.scmfarmPenalty || 0);
      if (penalty > 0 && typeof window !== 'undefined' && window
          && typeof window.confirm === 'function'
          && !window.confirm('提前解约要扣违约金 ¥' + penalty.toLocaleString('zh-CN')
            + '（定金两成），余下定金退回账上。确认解约吗？')) return;
      if (msg(scmFarmTerminate(b.dataset.scmfarmTerminate))) redraw();
    });
  });
}
/* ================= 财务管理中心 · 供应商付款审核（三单匹配） =================
 * 真实连锁餐饮付货款的规矩：到期付款前，财务把采购单（订了多少、
 * 什么价）、验收单（仓里实收多少、退了多少）、发票（票面金额）
 * 三张单对一遍，数量金额对齐才放行。缺发票、或票面金额与验收后
 * 应付对不上（多开、少开、退货冲了应付票却没重开），到期先挂账
 * 顺延——是供应商票的问题，不算逾期、不罚息、不伤关系，财务催票
 * 或退回重开，票到齐次日照常付。玩家可提前催票/退票重开保住账期
 * 与早付折扣，也可按票面金额先付一截、余款挂账等补票，或票面多开
 * 时按验收金额付清、差额作废。提前付款图折扣的那条道，票也须先齐
 * （货还没到仓的预付照旧，验收退货另有冲账）。钱只走中央厨房那本
 * 应付账与公司现金，不另起账、不重复扣。状态挂
 * GAME.state.money.finPayReview（资金域整体随存档走，旧档没有时
 * 懒种子；只看这页不动现金与应付，默认开局零变化）。 */
var FINPAY_CHASE_DAYS = 2;     /* 催票后供应商把发票送到的日子 */
var FINPAY_REISSUE_DAYS = 3;   /* 退回重开票、或补开余款票的日子 */
var FINPAY_BIG_LINE = 10000;   /* 财务亲手放行满这条线须老板拍板 */
function _finPayClean(s, day) {
  if (!s.docs || typeof s.docs !== 'object' || Array.isArray(s.docs)) s.docs = {};
  /* 应付编号写坏成 __proto__/constructor 时，催票记录只能落进
   * 自有键里，不许顺着原型链写到全局对象上（v3.09 深查 B）。 */
  try { Object.setPrototypeOf(s.docs, null); } catch (e) {}
  /* 原地清洗保对象身份：办到一半的动作手里攥着同一张单据记录，
   * 付不成要撤回时写得回去，不写进脱钩的旧对象。 */
  var keys = Object.keys(s.docs);
  keys.slice(0, Math.max(0, keys.length - 200)).forEach(function (k) {
    delete s.docs[k];
  });
  Object.keys(s.docs).forEach(function (k) {
    var v = s.docs[k];
    if (k.length > 64 || !v || typeof v !== 'object' || Array.isArray(v)) {
      delete s.docs[k];
      return;
    }
    v.etaDay = (_scmOpsNum(v.etaDay) != null && v.etaDay > 0 && v.etaDay <= day + 365)
      ? Math.floor(v.etaDay) : 0;
    v.etaKind = ['chase', 'reissue', 'topup'].indexOf(v.etaKind) >= 0 ? v.etaKind : '';
    v.fixed = false; /* 没有哪条正道会落这个标记，写坏的不许凭空造票 */
    v.waived = v.waived === true;
    v.waiveDay = (_scmOpsNum(v.waiveDay) != null && v.waiveDay > 0)
      ? Math.floor(v.waiveDay) : 0;
    v.proactive = v.proactive === true;
    v.partialPaid = Math.max(0, Math.min(10000000,
      Math.round(_scmOpsNum(v.partialPaid) || 0)));
    v.docNo = typeof v.docNo === 'string' ? v.docNo.slice(0, 32) : '';
    v.heldNotedDay = (_scmOpsNum(v.heldNotedDay) != null && v.heldNotedDay > 0)
      ? Math.floor(v.heldNotedDay) : 0;
  });
  if (!Array.isArray(s.ledger)) s.ledger = [];
  s.ledger = s.ledger.filter(function (x) {
    return x && typeof x === 'object' && _scmOpsNum(x.day) != null
      && typeof x.text === 'string';
  }).slice(-60).map(function (x) {
    return { day: Math.floor(x.day), text: x.text.slice(0, 300) };
  });
  if (_scmOpsNum(s.seq) == null || s.seq < 0) s.seq = 0;
  s.seq = Math.min(Math.floor(s.seq), 10000000);
  return s;
}
function _finPayPeek() {
  try {
    var m = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.money : null;
    if (!m || typeof m !== 'object') return null;
    var s = m.finPayReview;
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      return { docs: {}, ledger: [], seq: 0, _ephemeral: true };
    }
    return _finPayClean(s, _scmOpsDay());
  } catch (e) { return null; }
}
function _finPayState() {
  try {
    var m = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.money : null;
    if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
    if (!m.finPayReview || typeof m.finPayReview !== 'object'
        || Array.isArray(m.finPayReview)) {
      m.finPayReview = { docs: {}, ledger: [], seq: 0 };
    }
    return _finPayClean(m.finPayReview, _scmOpsDay());
  } catch (e) { return null; }
}
function _finPayFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '郑会计', text, '经营'); } catch (e) {}
}
function _finPayLog(s, text) {
  s.ledger.push({ day: _scmOpsDay(), text: text });
  if (s.ledger.length > 60) s.ledger.splice(0, s.ledger.length - 60);
}
function _finPayDocNo(s, day) {
  s.seq += 1;
  var dt = (typeof gameDate === 'function') ? gameDate(day)
    : new Date(2026, 4, 4 + (Math.floor(day) - 1));
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0')
    + String(dt.getDate()).padStart(2, '0');
  return 'FK-' + ymd + '-' + String(s.seq).padStart(3, '0');
}
/* 发票这一张单：随货到的票面金额按采购单金额开，偶有开错的
 * （多开、少开）；验收退货冲掉应付后，原票面自然比应付大。
 * 催到/重开/补开的票按验收后的应付金额开，到日子即算齐。 */
function _finPayInvoice(delivery, payable, doc, day) {
  /* 差额作废只在亲手办的当天算数；催到/重开/补开的票须有正经
   * 来历（etaKind），存档里光写个日子不算票到。 */
  if (doc && ((doc.waived && doc.waiveDay === day)
      || (doc.etaKind && doc.etaDay > 0 && doc.etaDay <= day))) {
    return { present: true, amount: Math.round(payable.amount), etaDay: 0, corrected: true };
  }
  var cargo = _scmOpsCargoDocs(delivery);
  if (!cargo.invoice) {
    return { present: false, amount: 0,
      etaDay: doc && doc.etaDay > day ? doc.etaDay : 0, corrected: false };
  }
  var r = _scmOpsHash(delivery.id + '|invoiceAmt|' + (delivery.supId || '')) % 10;
  var amount = Math.round(delivery.amount * (r === 3 ? 1.04 : r === 7 ? 0.94 : 1));
  return { present: true, amount: amount,
    etaDay: doc && doc.etaDay > day ? doc.etaDay : 0, corrected: false };
}
function _finPayRow(p, st, s, day) {
  var delivery = null, dup = 0;
  if (st && st.supply && Array.isArray(st.supply.deliveries)) {
    st.supply.deliveries.forEach(function (d) {
      if (d && d.orderId === undefined && d.id === p.orderId) {
        if (!delivery) delivery = d;
        dup += 1;
      }
    });
  }
  var amount = Math.round(_scmOpsNum(p.amount) || 0);
  /* 采购货款只要对得上采购单就走三单：单据重复、金额写坏成
   * 字符串/NaN 时照样挂账核对，不许退回「照旧到期付」绕过去。 */
  var gated = !!(p.supId && delivery);
  var doc = (s && s.docs && Object.prototype.hasOwnProperty.call(s.docs, p.id))
    ? s.docs[p.id] : null;
  var row = {
    id: p.id, supId: p.supId || '', supName: p.supName || '供应商',
    note: p.note || '', amount: amount,
    /* 罚息写坏成负数不许冲减货款、把大额打成小额绕拍板线 */
    lateFee: Math.max(0, Math.round(_scmOpsNum(p.lateFee) || 0)),
    dueDay: _scmOpsNum(p.dueDay) != null ? Math.floor(p.dueDay) : day,
    dueText: _scmOpsFmtDate(_scmOpsNum(p.dueDay) != null ? p.dueDay : day),
    state: p.state || '待付', gated: gated,
    orderText: '', acceptText: '', invoiceText: '', status: '照旧到期付',
    matched: false, held: false, invoiceAmount: 0, diff: 0,
    canChase: false, canReissue: false, canPartial: false,
    canWaivePay: false, canApprove: false, etaDay: 0, etaText: '',
    earlyDiscount: 0, earlyPayAmount: amount,
  };
  row.dueIn = row.dueDay - day;
  if (!gated) {
    row.orderText = '非采购货款';
    row.acceptText = '—'; row.invoiceText = '—';
    return row;
  }
  row.orderText = (delivery.inv || '') + ' ×' + delivery.qty + ' · '
    + _scmOpsMoney(delivery.amount);
  var scm = null;
  try {
    var inv = GAME.state.inventory;
    if (inv && inv.scmOps && inv.scmOps.accepted) scm = inv.scmOps.accepted[delivery.id] || null;
  } catch (e) {}
  var acceptOk = false;
  if (scm) {
    acceptOk = true;
    row.acceptText = '验收单 ' + (scm.docNo || '已签')
      + (scm.rejectValue ? ' · 退货冲 ' + _scmOpsMoney(scm.rejectValue) : '');
  } else if (delivery.state !== '已到货') {
    row.acceptText = _scmOpsFmtDate(delivery.arriveDay) + '到仓';
  } else if (day - Math.floor(delivery.arriveDay) > SCMOPS_ACCEPT_WINDOW) {
    acceptOk = true;
    row.acceptText = '过了验收的日子，默认收货';
  } else {
    row.acceptText = '货已到仓，等验收';
  }
  var invoice = _finPayInvoice(delivery, p, doc, day);
  row.invoiceAmount = invoice.amount;
  row.etaDay = invoice.etaDay;
  row.etaText = invoice.etaDay ? _scmOpsFmtDate(invoice.etaDay) : '';
  var tol = Math.max(1, Math.round(amount * 0.005));
  var mismatch = invoice.present && Math.abs(invoice.amount - amount) > tol;
  row.diff = invoice.present ? invoice.amount - amount : 0;
  /* 按票面先付了一截、余款补票还在路上：原票面自然比余款大，
   * 这不是票面多开，余款只能等补票，不许改走差额作废。 */
  var topupPending = !!(doc && doc.etaKind === 'topup' && doc.etaDay > day);
  if (topupPending) {
    row.invoiceText = '已按票面先付一截，余款补票' + row.etaText + '送到';
    row.diff = 0;
  } else if (!invoice.present) {
    row.invoiceText = invoice.etaDay
      ? '发票未到，已催票，' + row.etaText + '送到' : '发票未到';
  } else if (mismatch) {
    row.invoiceText = '票面 ' + _scmOpsMoney(invoice.amount)
      + (row.diff > 0 ? '，比应付多 ' + _scmOpsMoney(row.diff)
        : '，比应付少 ' + _scmOpsMoney(-row.diff))
      + (invoice.etaDay ? '；已退回重开，' + row.etaText + '新票到' : '');
  } else {
    row.invoiceText = '票面 ' + _scmOpsMoney(invoice.amount) + '，对得上';
  }
  row.matched = acceptOk && invoice.present && !mismatch && amount > 0 && !topupPending;
  row.canChase = !invoice.present && !invoice.etaDay && !topupPending;
  row.canReissue = mismatch && !invoice.etaDay && !topupPending;
  /* 票已退回重开/补开在途的，先等新票，不许中途改走先付或作废 */
  row.canPartial = mismatch && row.diff < 0 && acceptOk && invoice.amount > 0
    && amount > 0 && !invoice.etaDay && !topupPending;
  row.canWaivePay = mismatch && row.diff > 0 && acceptOk && amount > 0
    && !invoice.etaDay && !topupPending;
  row.canApprove = row.matched;
  row.held = !row.matched && day >= row.dueDay;
  row.status = row.matched ? '三单齐，可付款'
    : topupPending ? '等补票'
    : !invoice.present ? (invoice.etaDay ? '挂账等发票' : '缺发票')
    : mismatch ? '票面金额对不上'
    : delivery.state !== '已到货' ? '货还没到仓'
    : '等验收单';
  if (row.matched && day < row.dueDay
      && typeof kitchenEarlyPayQuote === 'function') {
    try {
      var q = kitchenEarlyPayQuote(p.id);
      if (q && q.ok) { row.earlyDiscount = q.discount || 0; row.earlyPayAmount = q.payAmount; }
    } catch (e) {}
  }
  return row;
}
function _finPayRows(s, day) {
  var st = _scmOpsKitchen();
  if (!st || !st.supply || !Array.isArray(st.supply.payables)) return null;
  return st.supply.payables
    .filter(function (p) {
      return p && typeof p.id === 'string' && p.state !== '已付'
        && _scmOpsNum(p.amount) != null && p.amount > 0;
    })
    .map(function (p) { return _finPayRow(p, st, s, day); })
    .sort(function (a, b) { return a.dueDay - b.dueDay; });
}
function finPayInfo() {
  var s = _finPayPeek();
  if (!s) return { ok: false, reason: '财务的账眼下打不开，稍后再看。' };
  var day = _scmOpsDay();
  var rows = _finPayRows(s, day);
  if (!rows) {
    return { ok: true, day: day, dateText: _scmOpsFmtDate(day), rows: [],
      totalDue: 0, matchedSum: 0, heldSum: 0, heldCount: 0, weekSum: 0,
      ledger: s.ledger.slice(-8).reverse(), bigLine: FINPAY_BIG_LINE,
      emptyText: '中央厨房的应付账眼下读不到，等采购下单挂了应付，这里逐笔对三张单。' };
  }
  var sum = function (f) {
    return rows.filter(f).reduce(function (n, r) { return n + r.amount; }, 0);
  };
  return {
    ok: true, day: day, dateText: _scmOpsFmtDate(day), rows: rows,
    totalDue: sum(function () { return true; }),
    matchedSum: sum(function (r) { return r.matched; }),
    heldSum: sum(function (r) { return r.held; }),
    heldCount: rows.filter(function (r) { return r.held; }).length,
    weekSum: sum(function (r) { return r.dueIn >= 0 && r.dueIn <= 7; }),
    ledger: s.ledger.slice(-8).reverse(), bigLine: FINPAY_BIG_LINE,
  };
}
function _finPayFind(payableId) {
  var st = _scmOpsKitchen();
  if (!st || !st.supply || !Array.isArray(st.supply.payables)) return null;
  var p = null, dup = 0;
  st.supply.payables.forEach(function (x) {
    if (x && x.id === payableId) { p = x; dup += 1; }
  });
  return dup === 1 ? { st: st, p: p } : null;
}
function _finPayDoc(s, payableId) {
  if (!s.docs[payableId]) {
    s.docs[payableId] = { etaDay: 0, etaKind: '', fixed: false, waived: false,
      waiveDay: 0, proactive: false, partialPaid: 0, docNo: '', heldNotedDay: 0 };
  }
  return s.docs[payableId];
}
function finPayChaseInvoice(payableId) {
  if (typeof payableId !== 'string' || !payableId) {
    return { ok: false, reason: '先说清催的是哪一笔货款的发票。' };
  }
  var found = _finPayFind(payableId);
  if (!found || found.p.state === '已付') {
    return { ok: false, reason: '没找到这笔还没付的货款，发票无从催起。' };
  }
  var s = _finPayState();
  if (!s) return { ok: false, reason: '财务的账眼下打不开，稍后再试。' };
  var day = _scmOpsDay();
  var row = _finPayRow(found.p, found.st, s, day);
  if (!row.gated) return { ok: false, reason: '这笔不是采购货款，不用对发票，到期照旧付。' };
  if (!row.canChase) {
    return { ok: false, reason: row.etaDay
      ? '已经催过票了，' + row.supName + '承诺' + row.etaText + '把发票送到，不用重复催。'
      : '这笔的发票已经到了，不用再催。' };
  }
  var doc = _finPayDoc(s, payableId);
  doc.etaDay = day + FINPAY_CHASE_DAYS;
  doc.etaKind = 'chase';
  doc.proactive = day < row.dueDay;
  doc.docNo = _finPayDocNo(s, day);
  var text = '催票单 ' + doc.docNo + '：财务郑会计催' + row.supName + '补发票（'
    + row.note + '，应付 ' + _scmOpsMoney(row.amount) + '，账期到' + row.dueText
    + '），对方承诺' + _scmOpsFmtDate(doc.etaDay) + '送到，票到齐才放行付款。';
  _finPayLog(s, text);
  _finPayFeed(text);
  return { ok: true, payableId: payableId, docNo: doc.docNo,
    etaDay: doc.etaDay, etaText: _scmOpsFmtDate(doc.etaDay), text: text };
}
function finPayReissueInvoice(payableId) {
  if (typeof payableId !== 'string' || !payableId) {
    return { ok: false, reason: '先说清退回重开的是哪一笔货款的发票。' };
  }
  var found = _finPayFind(payableId);
  if (!found || found.p.state === '已付') {
    return { ok: false, reason: '没找到这笔还没付的货款，发票无从退起。' };
  }
  var s = _finPayState();
  if (!s) return { ok: false, reason: '财务的账眼下打不开，稍后再试。' };
  var day = _scmOpsDay();
  var row = _finPayRow(found.p, found.st, s, day);
  if (!row.gated) return { ok: false, reason: '这笔不是采购货款，不用对发票，到期照旧付。' };
  if (!row.canReissue) {
    return { ok: false, reason: row.etaDay
      ? '已经退回重开了，' + row.supName + '承诺' + row.etaText + '把新票送到，不用重复退。'
      : '这笔的票面金额与应付对得上，不用重开。' };
  }
  var doc = _finPayDoc(s, payableId);
  doc.etaDay = day + FINPAY_REISSUE_DAYS;
  doc.etaKind = 'reissue';
  doc.proactive = day < row.dueDay;
  doc.docNo = _finPayDocNo(s, day);
  var text = '退票单 ' + doc.docNo + '：' + row.supName + '这张发票票面 '
    + _scmOpsMoney(row.invoiceAmount) + '，与验收后应付 ' + _scmOpsMoney(row.amount)
    + ' 对不上，财务退回重开，对方承诺' + _scmOpsFmtDate(doc.etaDay)
    + '按验收金额送新票；新票到之前这笔挂账顺延，不算逾期。';
  _finPayLog(s, text);
  _finPayFeed(text);
  return { ok: true, payableId: payableId, docNo: doc.docNo,
    etaDay: doc.etaDay, etaText: _scmOpsFmtDate(doc.etaDay), text: text };
}
/* 财务亲手放行满线先过大事门：探查不记账，被拦一分不动；
 * 老板亲手确认后正式过门，办不成把通过记录撤回。 */
function _finPayBigGate(amount, opts) {
  if (amount < FINPAY_BIG_LINE) return null;
  var gate = null;
  try {
    if (typeof governanceMajorExecuteGate === 'function') {
      var gateOpts = opts.founderConfirmed === true ? opts : { probe: true };
      gate = governanceMajorExecuteGate('invest', amount, gateOpts,
        { boardCheck: true, boardConsume: true });
    }
  } catch (e) { gate = null; }
  if (gate && gate.ok === false) {
    if (opts.founderConfirmed === true
        && typeof governanceMajorGateRollback === 'function') {
      try { governanceMajorGateRollback(opts); } catch (e) {}
    }
    return gate;
  }
  if (opts.founderConfirmed !== true) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      reason: '这一笔要付 ' + _scmOpsMoney(amount)
        + '，满了要你亲手拍板的那条线。确认三张单都对齐了、现在就付吗？' };
  }
  return null;
}
function _finPayGateRollback(opts) {
  if (opts && opts.founderConfirmed === true
      && typeof governanceMajorGateRollback === 'function') {
    try { governanceMajorGateRollback(opts); } catch (e) {}
  }
}
function _finPayPayNow(found, s, row, opts) {
  var p = found.p, day = _scmOpsDay();
  var gate = _finPayBigGate(row.amount + row.lateFee, opts);
  if (gate) return gate;
  var doc = _finPayDoc(s, p.id);
  var paid = 0, discount = 0;
  if (day < row.dueDay && typeof kitchenPayPayableEarly === 'function') {
    var r = kitchenPayPayableEarly(p.id);
    if (!r || r.ok !== true) {
      _finPayGateRollback(opts);
      return r && r.reason ? r
        : { ok: false, reason: '这笔货款眼下付不出去，先核对清楚再办。' };
    }
    paid = r.paid; discount = r.discount || 0;
  } else {
    if (typeof kitchenSpend !== 'function') {
      _finPayGateRollback(opts);
      return { ok: false, reason: '中央厨房的应付账眼下读不到，这笔先别付。' };
    }
    var total = row.amount + row.lateFee;
    if (!kitchenSpend(total, '付供应商货款 · ' + row.supName + '（' + row.note
        + '，三单对齐财务放行' + (row.lateFee ? '，含逾期罚息 ' + row.lateFee : '')
        + '）', p.supId, 'food')) {
      _finPayGateRollback(opts);
      return { ok: false, reason: '账上现金不够付这笔（要 ' + _scmOpsMoney(total)
        + '），先挂着，现金宽裕了再放行。' };
    }
    var wasOverdue = p.state === '逾期';
    p.state = '已付'; p.paidDay = day; p.paidAmount = total;
    var sup = (typeof kitchenSupplierById === 'function' && p.supId)
      ? kitchenSupplierById(p.supId) : null;
    if (sup) {
      sup.totalPaid = (sup.totalPaid || 0) + total;
      if (!wasOverdue && _scmOpsNum(sup.rel) != null) {
        sup.rel = Math.max(0, Math.min(100, sup.rel + 1));
      }
    }
    if (typeof kitchenLedger === 'function') {
      kitchenLedger(found.st, { kind: '付货款', supplierId: p.supId,
        amount: total, day: day,
        note: row.supName + ' ' + row.note + '（三单对齐，财务审核放行）' });
    }
    paid = total;
  }
  if (doc.proactive && day <= row.dueDay && p.supId
      && typeof kitchenSupplierById === 'function') {
    var sup2 = kitchenSupplierById(p.supId);
    if (sup2 && _scmOpsNum(sup2.rel) != null) {
      sup2.rel = Math.max(0, Math.min(100, sup2.rel + 1));
    }
  }
  doc.docNo = _finPayDocNo(s, day);
  var text = '付款单 ' + doc.docNo + '：采购单、验收单、发票三张对齐，财务郑会计审核放行，付'
    + row.supName + ' ' + _scmOpsMoney(paid) + '（' + row.note + '）'
    + (discount ? '，赶上早付折扣省了 ' + _scmOpsMoney(discount) : '')
    + (doc.proactive ? '；票是提前催齐的，没拖到账期最后一天，对方很满意' : '')
    + '。';
  _finPayLog(s, text);
  _finPayFeed(text);
  if (typeof kitchenSupplyBump === 'function') kitchenSupplyBump();
  return { ok: true, payableId: p.id, docNo: doc.docNo, paid: paid,
    discount: discount, text: text };
}
function finPayApprove(payableId, opts) {
  if (typeof payableId !== 'string' || !payableId) {
    return { ok: false, reason: '先说清放行的是哪一笔货款。' };
  }
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts))) {
    return { ok: false, reason: '这件事的交代没说清，先别办。' };
  }
  opts = opts || {};
  var found = _finPayFind(payableId);
  if (!found || found.p.state === '已付') {
    return { ok: false, reason: '没找到这笔还没付的货款，放行无从谈起。' };
  }
  var s = _finPayState();
  if (!s) return { ok: false, reason: '财务的账眼下打不开，稍后再试。' };
  var row = _finPayRow(found.p, found.st, s, _scmOpsDay());
  if (!row.gated) {
    return { ok: false, reason: '这笔不是采购货款，不走三单审核，到期照旧付。' };
  }
  if (!row.matched) {
    return { ok: false, reason: '三张单还没对齐（' + row.status + '）：采购单 '
      + row.orderText + '；验收单' + row.acceptText + '；发票' + row.invoiceText
      + '。对齐了财务才放行。' };
  }
  return _finPayPayNow(found, s, row, opts);
}
/* 票面少开：按票面金额先付这一截，余款挂账等供应商补开余款票，
 * 补票到齐再付余款——一笔应付只销已付的那截，不重复扣。 */
function finPayPartial(payableId, opts) {
  if (typeof payableId !== 'string' || !payableId) {
    return { ok: false, reason: '先说清先付的是哪一笔货款。' };
  }
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts))) {
    return { ok: false, reason: '这件事的交代没说清，先别办。' };
  }
  opts = opts || {};
  var found = _finPayFind(payableId);
  if (!found || found.p.state === '已付') {
    return { ok: false, reason: '没找到这笔还没付的货款，先付无从谈起。' };
  }
  var s = _finPayState();
  if (!s) return { ok: false, reason: '财务的账眼下打不开，稍后再试。' };
  var day = _scmOpsDay();
  var row = _finPayRow(found.p, found.st, s, day);
  if (!row.canPartial) {
    return { ok: false, reason: row.gated
      ? '这笔眼下不能按票面先付（' + row.status + '），票面与应付的关系先理清。'
      : '这笔不是采购货款，不走三单审核，到期照旧付。' };
  }
  var gate = _finPayBigGate(row.invoiceAmount, opts);
  if (gate) return gate;
  if (typeof kitchenSpend !== 'function'
      || !kitchenSpend(row.invoiceAmount, '付供应商货款（按票面先付） · '
        + row.supName + '（' + row.note + '）', found.p.supId, 'food')) {
    _finPayGateRollback(opts);
    return { ok: false, reason: '账上现金不够先付票面这一截（要 '
      + _scmOpsMoney(row.invoiceAmount) + '），整笔先挂着。' };
  }
  var p = found.p;
  var rest = row.amount - row.invoiceAmount;
  p.amount = rest;
  p.note = (p.note || '') + '（已按票面先付 ' + _scmOpsMoney(row.invoiceAmount)
    + '，余款等补票）';
  var sup = (typeof kitchenSupplierById === 'function' && p.supId)
    ? kitchenSupplierById(p.supId) : null;
  if (sup) sup.totalPaid = (sup.totalPaid || 0) + row.invoiceAmount;
  if (typeof kitchenLedger === 'function') {
    kitchenLedger(found.st, { kind: '付货款', supplierId: p.supId,
      amount: row.invoiceAmount, day: day,
      note: row.supName + ' ' + row.note + '（票面少开，按票面先付，余款 '
        + _scmOpsMoney(rest) + ' 等补票）' });
  }
  var doc = _finPayDoc(s, p.id);
  doc.partialPaid += row.invoiceAmount;
  doc.etaDay = day + FINPAY_REISSUE_DAYS;
  doc.etaKind = 'topup';
  doc.proactive = day < row.dueDay;
  doc.docNo = _finPayDocNo(s, day);
  var text = '付款单 ' + doc.docNo + '：' + row.supName + '这张票只开了 '
    + _scmOpsMoney(row.invoiceAmount) + '，财务按票面先付这一截，余款 '
    + _scmOpsMoney(rest) + ' 挂账，对方承诺' + _scmOpsFmtDate(doc.etaDay)
    + '补开余款票，票到齐再付余款。';
  _finPayLog(s, text);
  _finPayFeed(text);
  if (typeof kitchenSupplyBump === 'function') kitchenSupplyBump();
  return { ok: true, payableId: p.id, docNo: doc.docNo,
    paid: row.invoiceAmount, rest: rest, etaDay: doc.etaDay,
    etaText: _scmOpsFmtDate(doc.etaDay), text: text };
}
/* 票面多开：按验收后的应付金额付清，差额作废并通知供应商——
 * 多开的那截一分不付，付不成差额作废也一并撤回。 */
function finPayWaiveAndPay(payableId, opts) {
  if (typeof payableId !== 'string' || !payableId) {
    return { ok: false, reason: '先说清付清的是哪一笔货款。' };
  }
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts))) {
    return { ok: false, reason: '这件事的交代没说清，先别办。' };
  }
  opts = opts || {};
  var found = _finPayFind(payableId);
  if (!found || found.p.state === '已付') {
    return { ok: false, reason: '没找到这笔还没付的货款，付清无从谈起。' };
  }
  var s = _finPayState();
  if (!s) return { ok: false, reason: '财务的账眼下打不开，稍后再试。' };
  var day = _scmOpsDay();
  var row = _finPayRow(found.p, found.st, s, day);
  if (!row.canWaivePay) {
    return { ok: false, reason: row.gated
      ? '这笔眼下不能按验收金额付清（' + row.status + '），先把三张单理清。'
      : '这笔不是采购货款，不走三单审核，到期照旧付。' };
  }
  var doc = _finPayDoc(s, payableId);
  var wasWaived = doc.waived, wasWaiveDay = doc.waiveDay || 0;
  doc.waived = true;
  doc.waiveDay = day;
  var row2 = _finPayRow(found.p, found.st, s, day);
  var r = _finPayPayNow(found, s, row2, opts);
  if (!r || r.ok !== true) {
    doc.waived = wasWaived; doc.waiveDay = wasWaiveDay; return r;
  }
  r.waivedDiff = row.diff;
  return r;
}
/* 到期付款前的三单核对（中央厨房日推进调用）：三张单没对齐的
 * 先挂账顺延，不算逾期、不罚息；缺票/票面不符的财务当场催票或
 * 退回重开，票到齐次日照常付。非采购应付、单据已归档的照旧付。 */
function finPayDueHold(p, day) {
  try {
    if (!p || typeof p.id !== 'string' || p.state === '已付') return null;
    var st = _scmOpsKitchen();
    if (!st) return null;
    var peek = _finPayPeek();
    if (!peek) return null;
    var row = _finPayRow(p, st, peek, day);
    if (!row.gated || row.matched) return null;
    var s = _finPayState();
    if (!s) return null;
    var doc = _finPayDoc(s, p.id);
    var row2 = _finPayRow(p, st, s, day);
    if (row2.matched) return null;
    if (row2.canChase) {
      /* 催票日子从账期到期那天算，不从这次推进落到的日子算：
       * 一次快进跳过账期与逐日推进，票到齐付清的结果要一致。 */
      doc.etaDay = row2.dueDay + FINPAY_CHASE_DAYS;
      doc.etaKind = 'chase';
      doc.docNo = _finPayDocNo(s, day);
      var t1 = row2.supName + '的货款 ' + _scmOpsMoney(row2.amount)
        + ' 账期到了，发票还没送到，财务先挂账顺延并催票（催票单 ' + doc.docNo
        + '），对方承诺' + _scmOpsFmtDate(doc.etaDay)
        + '送票；票没到不算我们逾期、不罚息，票到齐次日就付。';
      _finPayLog(s, t1); _finPayFeed(t1);
    } else if (row2.canReissue) {
      doc.etaDay = row2.dueDay + FINPAY_REISSUE_DAYS;
      doc.etaKind = 'reissue';
      doc.docNo = _finPayDocNo(s, day);
      var t2 = row2.supName + '的货款 ' + _scmOpsMoney(row2.amount)
        + ' 账期到了，票面 ' + _scmOpsMoney(row2.invoiceAmount)
        + ' 与验收后应付对不上，财务退回重开（退票单 ' + doc.docNo
        + '）并挂账顺延，对方承诺' + _scmOpsFmtDate(doc.etaDay)
        + '送新票；新票没到不算我们逾期、不罚息。';
      _finPayLog(s, t2); _finPayFeed(t2);
    } else if (doc.heldNotedDay !== day) {
      doc.heldNotedDay = day;
      var t3 = row2.supName + '的货款 ' + _scmOpsMoney(row2.amount)
        + ' 账期到了，三张单还没对齐（' + row2.status
        + '），财务先挂账顺延，对齐了次日就付，不算逾期、不罚息。';
      _finPayLog(s, t3); _finPayFeed(t3);
    }
    /* 快进已经跳过票到齐的日子：不再挂账，这次推进就照常付清 */
    if (doc.etaDay > 0 && doc.etaDay <= day
        && (row2.canChase || row2.canReissue)) return null;
    return { hold: true, status: row2.status, etaDay: doc.etaDay || 0 };
  } catch (e) { return null; }
}
/* 提前付款图折扣的那条道，票须先齐：缺票或票面金额对不上的，
 * 先去财务中心催票/退票重开，票齐了再提前付，折扣照算。 */
function finPayEarlyBlock(p) {
  try {
    if (!p || typeof p.id !== 'string') return null;
    var st = _scmOpsKitchen();
    var peek = _finPayPeek();
    if (!st || !peek) return null;
    var row = _finPayRow(p, st, peek, _scmOpsDay());
    if (!row.gated) return null;
    if (row.canChase || row.canReissue
        || row.status === '缺发票' || row.status === '挂账等发票'
        || row.status === '等补票'
        || row.status === '票面金额对不上') {
      return { ok: false, reason: row.supName + '这笔货款的发票还没对齐（'
        + row.invoiceText + '），财务规矩是票齐了才付款。先去财务管理中心'
        + '「供应商付款审核」催票或退回重开，票到齐再提前付，折扣照算。' };
    }
    return null;
  } catch (e) { return null; }
}
function finPayHTML(info) {
  info = info && info.ok ? info : finPayInfo();
  if (!info.ok) return '<h4>供应商付款审核</h4><div style="font-size:12px;color:var(--mut);font-weight:700">'
    + _scmOpsEsc(info.reason) + '</div>';
  var head = '<h4>供应商付款审核</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:8px">'
    + info.dateText + ' · 财务郑会计逐笔对三张单：采购单订了多少、验收单实收多少、发票票面多少，'
    + '三张对齐才放行付款。缺发票或票面金额对不上的，到期先挂账顺延，不算逾期、不罚息，催票或退回重开，票到齐次日付；'
    + '提前付款图折扣，票也须先齐。票面少开的可按票面先付一截、余款等补票；票面多开的可退回重开，或按验收金额付清、差额作废。'
    + '亲手放行满 ' + _scmOpsMoney(info.bigLine) + ' 的，要你拍板。</div>'
    + '<div style="display:flex;gap:18px;flex-wrap:wrap;font-size:12.5px;font-weight:800;margin-bottom:10px">'
    + '<span>还没付的货款 ' + _scmOpsMoney(info.totalDue) + '</span>'
    + '<span style="color:#7BC98F">三单齐可付 ' + _scmOpsMoney(info.matchedSum) + '</span>'
    + '<span>七天内到期 ' + _scmOpsMoney(info.weekSum) + '</span>'
    + (info.heldCount
      ? '<span style="color:#F5C86B">挂账等单 ' + info.heldCount + ' 笔 · '
        + _scmOpsMoney(info.heldSum) + '</span>' : '')
    + '</div>';
  if (!info.rows.length) {
    return head + '<div style="font-size:12px;color:var(--mut);font-weight:700">'
      + _scmOpsEsc(info.emptyText
        || '眼下没有还没付的供应商货款。去中央厨房下单，挂了应付后，财务在这里逐笔对采购单、验收单与发票。')
      + '</div>'
      + '<div id="finPayReviewMsg" style="font-size:12.5px;font-weight:800;margin-top:10px"></div>';
  }
  var rows = info.rows.slice(0, 12).map(function (r) {
    var btns = [];
    if (r.canChase) btns.push('<button class="actBtn" data-finpay="chase:' + _scmOpsEsc(r.id) + '">催发票</button>');
    if (r.canReissue) btns.push('<button class="actBtn" data-finpay="reissue:' + _scmOpsEsc(r.id) + '">退回重开票</button>');
    if (r.canPartial) btns.push('<button class="actBtn blue" data-finpay="partial:' + _scmOpsEsc(r.id) + '">按票面先付 ' + _scmOpsMoney(r.invoiceAmount) + '</button>');
    if (r.canWaivePay) btns.push('<button class="actBtn blue" data-finpay="waive:' + _scmOpsEsc(r.id) + '">按验收金额付清，差额作废</button>');
    if (r.canApprove) btns.push('<button class="actBtn" data-finpay="approve:' + _scmOpsEsc(r.id) + '">审核放行，付 '
      + _scmOpsMoney(r.dueIn > 0 ? r.earlyPayAmount : r.amount + r.lateFee)
      + (r.earlyDiscount ? '（早付省 ' + _scmOpsMoney(r.earlyDiscount) + '）' : '') + '</button>');
    var pill = r.matched ? '' : (r.held ? ' warn' : ' mid');
    return '<div class="kvR"><span>' + _scmOpsEsc(r.supName) + ' · ' + _scmOpsEsc(r.note)
      + '<br><small style="color:var(--mut)">采购单 ' + _scmOpsEsc(r.orderText)
      + ' · 验收单' + _scmOpsEsc(r.acceptText)
      + ' · 发票' + _scmOpsEsc(r.invoiceText)
      + '<br>应付 ' + _scmOpsMoney(r.amount)
      + (r.lateFee ? ' + 罚息 ' + _scmOpsMoney(r.lateFee) : '')
      + ' · 账期到' + r.dueText
      + (r.dueIn > 0 ? '（还有 ' + r.dueIn + ' 天）'
        : r.dueIn === 0 ? '（就是今天）' : '（已过账期，挂账等单）')
      + '</small></span>'
      + '<span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end">'
      + '<span class="pill' + pill + '">' + r.status + '</span>' + btns.join('') + '</span></div>';
  }).join('');
  var logRows = info.ledger.length ? info.ledger.map(function (x) {
    return '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.07)">'
      + _scmOpsFmtDate(x.day) + ' · ' + _scmOpsEsc(x.text) + '</div>';
  }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有催票、退票与放行付款的记录。</div>';
  return head + rows
    + (info.rows.length > 12
      ? '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">先看最近到期的 12 笔，其余 '
        + (info.rows.length - 12) + ' 笔到期前财务都会逐笔对。</div>' : '')
    + '<div id="finPayReviewMsg" style="font-size:12.5px;font-weight:800;margin-top:10px"></div>'
    + '<h4 style="margin-top:14px">最近的记录</h4>' + logRows;
}
function finPayBind(el, redraw) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  var msg = function (r) {
    var m = el.querySelector('#finPayReviewMsg');
    if (m && r && r.ok === false) m.textContent = r.reason || '这件事暂时办不了。';
    return !(r && r.ok === false);
  };
  var retry = function (fn) {
    var r = fn(null);
    if (r && r.ok === false && r.needFounderConfirm
        && typeof window !== 'undefined' && window
        && typeof window.confirm === 'function'
        && window.confirm(r.reason)) r = fn({ founderConfirmed: true });
    return r;
  };
  el.querySelectorAll('[data-finpay]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.dataset.finpay || '').split(':');
      var act = parts[0], id = parts.slice(1).join(':');
      var r = act === 'chase' ? finPayChaseInvoice(id)
        : act === 'reissue' ? finPayReissueInvoice(id)
        : act === 'partial' ? retry(function (o) { return finPayPartial(id, o); })
        : act === 'waive' ? retry(function (o) { return finPayWaiveAndPay(id, o); })
        : retry(function (o) { return finPayApprove(id, o); });
      if (msg(r)) redraw();
    });
  });
}
/* v3.17 B 组：卡片按钮直调的入口办不成时把原因当场说给老板听
 *（此前只重渲染，现金不够/条件没到都像没点中）。只包按钮会调的
 * 入口：日推进/自检/刷新/下载/显隐不包，免得后台调用也弹窗；
 * 大事确认不包提示，原因已在确认框里说。重复挂载只包一次。 */
function _hqCardMsgWrap(namespaces) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.mut) return;
    (namespaces || []).forEach(function (ns) {
      var bag = GAME.mut[ns];
      if (!bag || typeof bag !== 'object') return;
      Object.keys(bag).forEach(function (k) {
        if (/^(tick|checkNow|refresh|restore|download|show)/.test(k)) return;
        /* 这几支界面入口自己会提示原因，包了会说两遍 */
        if (k === 'esop2Leave' || k === 'fileClaim' || k === 'trustMemberLeave' ||
            k === 'issueNote' || k === 'signGuarantee') return;
        var fn = bag[k];
        if (typeof fn !== 'function' || fn._v317Msg) return;
        var wrapped = function () {
          var r = fn.apply(this, arguments);
          if (r && r.ok === false && !r.needFounderConfirm && r.reason &&
              typeof toastMsg === 'function') toastMsg('⚠ ' + r.reason);
          return r;
        };
        wrapped._v317Msg = true;
        bag[k] = wrapped;
      });
    });
  } catch (e) {}
}
/* 年度营收折算口径（v4.21）：逐日实收够 7 天用近 30 天实收日均
 * 折年；只有昨日实收就按昨日折并明说；还没有实收时才用接管时
 * 各店账面日均推算（有档案店放大到全国店数），明说推算，不冒充
 * 今日营收。推算段与实收段日均差一截，换段时数字跳是口径换了，
 * 不是营收掉了。 */
function hqAnnualRevInfo(stores, totalStores) {
  var list = Array.isArray(stores) ? stores : [];
  var total = (typeof totalStores === 'number' && totalStores > 0)
    ? totalStores : Math.max(1, list.length);
  var hist = [];
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
      var byDay = {};
      SIM.cashHistory.forEach(function (h) {
        if (h && typeof h.day === 'number' && typeof h.rev === 'number') byDay[h.day] = h;
      });
      hist = Object.keys(byDay).map(function (k) { return byDay[k]; })
        .sort(function (a, b) { return a.day - b.day; }).slice(-30);
    }
  } catch (e) {}
  var daily = 0, days = 0, label = '';
  if (hist.length >= 7) {
    daily = hist.reduce(function (n, h) { return n + h.rev; }, 0) / hist.length;
    days = hist.length;
    label = '按近' + days + '天实收日均折算';
  } else if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle &&
      typeof SIM.lastSettle.rev === 'number' && SIM.lastSettle.rev > 0) {
    daily = SIM.lastSettle.rev;
    days = 1;
    label = '按昨日实收折算';
  } else {
    var dayRevSum = list.reduce(function (n, st) { return n + (st.revenue || 0); }, 0);
    daily = dayRevSum * total / Math.max(1, list.length);
    label = '按接管时各店账面日均推算';
  }
  return {
    annRevYi: +((daily * 365) / 100000000).toFixed(2),
    dailyYuan: Math.round(daily), days: days, label: label,
  };
}
function renderMod(el, d, mod) {
  if (!mod.sp) {
    if (d.id === 'fin' && typeof finPatchStaticRows === 'function') finPatchStaticRows(mod);
    if (d.id === 'str') {
      mod.rows.forEach(function (r) {
        if (r[0] === '企业估值') {
          var vs = (typeof valLatestSummary === 'function') ? valLatestSummary() : null;
          var _fmtV = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
          r[1] = vs ? (_fmtV(vs.midC / 100) + ' · ' + (vs.dateLabel || '')) : '尚未估值';
        }
      });
    }
    /* 会员运营行摆的是外卖回头指数：开局 41，差评好评推着
     * 走，不是近 30 天真数出来的复购率，标清再摆。 */
    if (mod.t === '会员运营') {
      mod.rows.forEach(function (r) {
        if (r[0] === '外卖回头指数' || r[0] === '复购率（30 天）') {
          try {
            var _rep = (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.delivRepurchase === 'function') ? GAME.sel.delivRepurchase() : null;
            if (typeof _rep === 'number' && isFinite(_rep)) {
              r[1] = (Math.round(_rep * 10) / 10) +
                '（开局 41 · 不是近30天实测）';
            }
          } catch (e) {}
        }
      });
    }
    el.innerHTML = '<h4>' + mod.t + '</h4>' + mod.rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] === 'warn' ? ' style="color:#FF9D9D"' : r[2] === 'mid' ? ' style="color:#F5C86B"' : '') + '>' + dispVal(r[1]) + '</b></div>').join(''); return; }
  if (mod.sp === 'ceohub') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（CEO 经营总览）。全局量全部 typeof 守卫，
    // 沙箱里缺失时用 fallback，不抛错；不动总部总览 secHQ。
    const _fmtC = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const _fdC = (typeof fmtDate === 'function') ? fmtDate : function (d0) { var dt = new Date(2026, 4, 4 + (Math.floor(d0) - 1)); return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日'; };
    const _cashNow = function () { return (typeof GAME_CASH !== 'undefined') ? GAME_CASH : 0; };
    const _loanNow = function () { return (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : 0; };
    const _lead = function (dp) { return (typeof leadName === 'function') ? leadName(dp) : (dp.lead || ''); };
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof seedCross === 'function') seedCross();
    const stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const totalStores = (typeof GAME_STORES !== 'undefined' ? GAME_STORES : 68);
    const openCnt = stores.filter(s => (s.status || '营业中') === '营业中').length;
    const stoppedCnt = stores.length - openCnt;
    const avgHealth = stores.length ? (stores.reduce((n, s) => n + (s.health || 85), 0) / stores.length).toFixed(1) : '88.0';
    const avgRating = stores.length ? (stores.reduce((n, s) => n + (s.rating || 4.3), 0) / stores.length).toFixed(1) : '4.3';
    const dayRevSum = stores.reduce((n, s) => n + (s.revenue || 0), 0);
    const scale = totalStores / Math.max(1, stores.length);
    const annRev = hqAnnualRevInfo(stores, totalStores);
    const annRevYi = annRev.annRevYi;
    const lastSet = (typeof SIM !== 'undefined' && SIM.lastSettle) ? SIM.lastSettle : null;
    const liveToday = (typeof SIM !== 'undefined' && SIM.today) ? (SIM.today.rev || 0) : 0;
    const _loanSplit = hqLoanSplit();
    const _loanDailyTxt = (!_loanSplit.known || _loanSplit.dailyInt == null)
      ? '日息暂缺'
      : '台账内日息约 ' + _fmtC(_loanSplit.dailyInt) +
        (_loanSplit.oldBal > 0
          ? ' · 旧贷 ' + _fmtC(_loanSplit.oldBal) + '利息暂缺' : '');
    const paySum = (typeof SIM !== 'undefined' && SIM.calcPayrollSummary) ? SIM.calcPayrollSummary() : null;
    const spend = (typeof hqDailySpendYuan === 'function') ? hqDailySpendYuan() : null;
    const monthlyFixed = (paySum ? paySum.totalCost : 0) + stores.reduce((n, s) => n + ((s.area || 180) * 120), 0) * scale;
    const dailySpend = spend ? spend.dailyYuan : (monthlyFixed > 0 ? monthlyFixed / 30 : 0);
    const safeDays = (typeof hqCashSafeDays === 'function') ? hqCashSafeDays(_cashNow(), dailySpend) : null;
    const safeTxt = safeDays == null ? '支出账还没记够，先算不了'
      : '按' + (spend ? '近' + spend.days + '天日均支出 ' + _fmtC(spend.dailyYuan) : '月薪与房租折日均支出 ' + _fmtC(Math.round(dailySpend))) + '，可支撑约 ' + safeDays + ' 天';

    // 2) Strategic OKRs & Plans
    const activePlans = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.filter(p => p.status === 'active') : [];
    const okrs = [
      ['全国门店规模目标', totalStores + ' / 100 家', Math.min(100, Math.round(totalStores))],
      ['年度营收目标（¥3.0 亿 · ' + annRev.label + '）', '折算年化 ¥' + annRevYi + ' 亿', Math.min(100, Math.round(annRevYi / 3 * 100))],
      ['有档案门店平均健康度（目标 90）', avgHealth + ' 分 · 均分 ' + avgRating, Math.min(100, Math.round(+avgHealth))],
    ];

    // 3) CEO Sign-off Queue (APPR)
    const pendAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' || a.status === '已批准').sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, 5) : [];

    // 4) 14-Center Efficiency Leaderboard
    const deptRows = DEPTS.map(dp => {
      const eff = typeof deptEffLive === 'function' ? deptEffLive(dp) : dp.eff;
      /* 在岗口径与工作台 deptStaffed 统一（v4.49）：含试用期，
       * 此前只数 status=在职，与工作台对不上。 */
      const onJob = (typeof deptStaffed === 'function') ? deptStaffed(dp.id)
        : (typeof EMP !== 'undefined' && EMP) ? EMP.filter(e => e.dept === dp.id).length : dp.hc;
      const apCnt = (typeof APPR !== 'undefined' && APPR) ? APPR.filter(a => a.dept === dp.name && a.status === '待审批').length : 0;
      return { dp, eff, onJob, apCnt };
    }).sort((a, b) => b.eff - a.eff);

    // 5) Cross-center Red Flags
    const flags = [];
    stores.forEach(s => {
      if ((s.status || '营业中') !== '营业中') flags.push({ lv: '高', tx: s.name + ' 当前处于「' + s.status + '」状态', dept: '运营管理中心', act: () => { if (typeof window !== 'undefined' && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.id); } });
      else if ((s.health || 90) < 80 || (s.rating || 5) < 4) flags.push({ lv: '中', tx: s.name + ' 评分 ' + s.rating + ' / 健康度 ' + s.health + ' 分', dept: '运营管理中心', act: () => { if (typeof window !== 'undefined' && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.id); } });
    });
    ((typeof BIZ !== 'undefined' && BIZ.inv) ? BIZ.inv : []).forEach(r => { if (r[4] === '告急') flags.push({ lv: '高', tx: '中央仓「' + r[0] + '」库存告急（仅够 ' + r[3].toFixed(1) + ' 天）', dept: '供应链中心', act: () => { if (typeof openSheet === 'function') openSheet('supply', '供应链'); } }); });
    if (typeof SIM !== 'undefined' && SIM.tax && SIM.tax.pendingReturns && SIM.tax.pendingReturns.length) {
      const rt = SIM.tax.pendingReturns[0];
      flags.push({ lv: rt.status === '逾期' ? '高' : '中', tx: rt.period + ' ' + rt.title + '（' + rt.status + ' · ' + _fmtC(rt.taxDue) + '）', dept: '财务管理中心', act: () => { if (typeof openWorkbenchMod === 'function') openWorkbenchMod('fin', 'tax'); } });
    }
    if (typeof EMP !== 'undefined' && EMP && typeof computeIntent === 'function') {
      const highRisk = EMP.filter(e => e.potential === '高' && computeIntent(e) >= 65);
      if (highRisk.length) flags.push({ lv: '中', tx: '高潜骨干 ' + highRisk[0].name + ' 离职意愿偏高（' + computeIntent(highRisk[0]) + '%）', dept: '人力资源中心', act: () => { if (typeof openProfile === 'function') openProfile(highRisk[0].id); } });
    }

    // 6) CEO Directives (XTASK)
    const tasks = (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) ? XTASK.filter(t => t.pr < 100).slice(0, 5) : [];

    // 8) Executive Briefing (LIFE.feed / SIM.logArr)
    const feeds = (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.feed) && LIFE.feed.length)
      ? LIFE.feed.slice(0, 6).map(f => _fdC(f.day) + ' · ' + f.dept + ' · ' + f.actor + ' ' + f.text)
      : (typeof SIM !== 'undefined' && SIM.logArr ? SIM.logArr.slice(0, 6).map(l => _fdC(l.day) + ' ' + l.time + ' · [' + l.kind + '] ' + l.text) : []);

    el.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px">' +
        [['可用现金 / 安全天数', _fmtC(_cashNow()), safeTxt], ['银行贷款', _fmtC(_loanNow()), _loanDailyTxt], ['有档案门店今日实时 / 昨日全国营收', _fmtC(liveToday), lastSet ? ('昨日全国' + totalStores + '店 ' + _fmtC(lastSet.rev) + ' · 净利 ' + _fmtC(lastSet.profit)) : ('有档案门店今日合计 ' + _fmtC(dayRevSum))], ['全国门店网络', totalStores + ' 家', '有档案 ' + stores.length + ' 家 · 营业 ' + openCnt + ' / 停业 ' + stoppedCnt]].map(k => '<div class="kpiS glass" style="padding:7px 10px"><div class="l">' + k[0] + '</div><div class="v" style="font-size:15.5px">' + k[1] + '</div><div class="d">' + k[2] + '</div></div>').join('') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">年度战略目标与扩张管线</b>' +
          okrs.map(o => '<div style="margin-top:6px"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:700"><span>' + o[0] + '</span><b style="color:#EAF2FB">' + o[1] + '</b></div><div class="bar2" style="margin-top:3px"><i style="width:' + o[2] + '%"></i></div></div>').join('') +
          '<div class="kvR" style="margin-top:6px"><span>进行中扩张批次</span><b>' + (activePlans.length ? activePlans.length + ' 批筹建中' : '暂无进行中扩张') + '</b></div>' +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">资本运作与银行授信（台账内年化 3.85%）</b>' +
          '<div class="kvR" style="margin-top:4px"><span>当前贷款余额</span><b>' + _fmtC(_loanNow()) + '（' + _loanDailyTxt + '）</b></div>' +
          (_loanSplit.known && _loanSplit.oldBal > 0 ? '<div class="kvR"><span>其中旧贷（不在台账里）</span><b>' + _fmtC(_loanSplit.oldBal) + ' · 利息暂缺</b></div>' : '') +
          '<div class="kvR"><span>新开 1 家的装修设备</span><b>¥116,000（现金够付 ' + Math.floor(_cashNow() / 116000) + ' 家的装修设备，铺租押金与人工另算）</b></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="actBtn" id="ceoBorrow20">授信放款 +¥20万</button><button class="actBtn" id="ceoBorrow50">授信放款 +¥50万</button><button class="actBtn blue" id="ceoRepay20">提前还贷 ¥20万</button></div>' +
          '<div id="ceoCapMsg" style="font-size:11.5px;color:#7BC98F;font-weight:800;margin-top:5px"></div>' +
        '</div>' +
      '</div>' +
      '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;margin-bottom:10px">' +
        '<b style="font-size:12px;color:#FFD98A">CEO 终审与高额决策签批（待处理 ' + pendAppr.length + ' 件）</b>' +
        (pendAppr.length ? '<table class="pl" style="margin-top:5px"><tr><th>单号 · 事项</th><th>申请部门</th><th class="r">金额</th><th>状态</th><th></th></tr>' + pendAppr.map(a => '<tr><td>' + a.no + ' · ' + a.title + '</td><td>' + a.dept + '</td><td class="r">' + (a.amount ? _fmtC(a.amount) : '—') + '</td><td><span class="pill ' + (a.status === '待审批' ? 'mid' : '') + '">' + a.status + '</span></td><td class="r">' + (a.status === '待审批' ? '<button class="actBtn" data-ceo-ok="' + a.id + '" style="padding:2px 7px">批准</button> <button class="actBtn red" data-ceo-no="' + a.id + '" style="padding:2px 7px">驳回</button>' : '<button class="actBtn blue" data-ceo-ex="' + a.id + '" style="padding:2px 7px">执行</button>') + '</td></tr>').join('') + '</table>' : '<div class="cpNote" style="margin-top:4px">当前暂无需要 CEO 终审的待批单据。</div>') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">全公司跨中心红线预警（' + flags.length + ' 项）</b>' +
          (flags.length ? flags.slice(0, 4).map((fl, fi) => '<div class="kvR"><span><span class="pill ' + (fl.lv === '高' ? 'warn' : 'mid') + '">' + fl.lv + '</span> ' + fl.tx + '</span><span style="display:flex;gap:4px"><button class="actBtn" data-ceo-fl="' + fi + '" style="padding:2px 6px;font-size:10.5px">处理</button><button class="actBtn blue" data-ceo-sup="' + fi + '" style="padding:2px 6px;font-size:10.5px">督办</button></span></div>').join('') : '<div class="cpNote" style="margin-top:4px">各中心运营平稳，暂无重大红线预警。</div>') +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">下发重点督办 / 重点任务（' + tasks.length + ' 项）</b>' +
          '<div style="display:flex;gap:5px;margin:6px 0"><input id="ceoDirTxt" placeholder="输入督办指令…" style="flex:1;background:rgba(18,40,68,.75);border:1px solid var(--line);border-radius:6px;color:#fff;padding:4px 8px;font:inherit;font-size:11.5px"><select id="ceoDirDept" style="background:rgba(18,40,68,.75);border:1px solid var(--line);border-radius:6px;color:#FFD98A;padding:4px;font:inherit;font-size:11.5px">' + DEPTS.filter(x => x.id !== 'ceo').map(x => '<option>' + x.name + '</option>').join('') + '</select><button class="actBtn" id="ceoDirSend" style="padding:4px 9px">派发</button></div>' +
          tasks.slice(0, 3).map((t, ti) => { const _w = (typeof taskUrgeWait === 'function') ? taskUrgeWait(t) : 0; const _due = t.due < gDay ? ' · 逾期 ' + (gDay - t.due) + ' 天' : t.due === gDay ? ' · 今天到期' : ' · 还剩 ' + (t.due - gDay) + ' 天'; return '<div class="kvR"><span>' + t.name + '（' + t.dept + _due + ((t.urgeN || 0) > 0 ? ' · 催过 ' + t.urgeN + ' 次' : '') + '）</span><span><b>' + t.pr + '%</b> <button class="actBtn" data-ceo-tk="' + ti + '" style="padding:1px 6px;font-size:10.5px;margin-left:4px' + (_w > 0 ? ';opacity:.55' : '') + '"' + (_w > 0 ? ' disabled' : '') + '>' + (_w > 0 ? '已催 · ' + _w + ' 天后再催' : '催办') + '</button></span></div>'; }).join('') +
        '</div>' +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1.1fr 1fr;gap:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">'+DEPTS.length+' 大中心执行力透视（点击进入）</b>' +
          '<table class="pl" style="margin-top:4px"><tr><th>中心 · 负责人</th><th class="r">效率</th><th class="r">在岗/编</th><th class="r">预算消耗</th><th class="r">待批</th></tr>' +
          deptRows.map(r => '<tr data-ceo-dp="' + r.dp.id + '" style="cursor:pointer"><td>' + r.dp.name + ' · <span style="color:var(--mut)">' + portraitImg(_lead(r.dp), 24) + ' ' + _lead(r.dp) + '</span></td><td class="r" style="color:' + (r.eff >= 90 ? '#7BC98F' : r.eff < 80 ? '#FF9D9D' : '#FFD98A') + '"><b>' + r.eff + '</b></td><td class="r">' + r.onJob + '/' + r.dp.hc + '</td><td class="r">' + '暂缺 · 本月已过 ' + _hqMonthElapsedPct() + '%</td><td class="r">' + (r.apCnt || '—') + '</td></tr>').join('') +
        '</table></div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">高管经营简报与近期大事</b>' +
          (feeds.length ? feeds.map(f => '<div style="font-size:11.5px;color:var(--mut);padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.07);line-height:1.5">' + f + '</div>').join('') : '<div class="cpNote" style="margin-top:4px">暂无新动态。</div>') +
        '</div>' +
      '</div>';
    // v2.47 数据深化：经营总览自定义看板/异动说明/门店比一比（databoard.js 只读现算）
    if (typeof dbBoardHTML === 'function') { try { el.innerHTML += dbBoardHTML(); } catch (e) {} }
    el.querySelectorAll('[data-db-toggle]').forEach(b => b.addEventListener('click', () => { const r = GAME.mut.databoard.toggle(b.dataset.dbToggle); if (r && r.ok === false) { const m = el.querySelector('#dbMsg'); if (m) m.textContent = r.reason || '这一项暂时改不了'; return; } renderMod(el, d, mod); }));
    el.querySelectorAll('[data-db-reset]').forEach(b => b.addEventListener('click', () => { GAME.mut.databoard.reset(); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-db-move]').forEach(b => b.addEventListener('click', () => { const p = String(b.dataset.dbMove).split(':'); const r = GAME.mut.databoard.move(p[0], +p[1]); if (r && r.ok === false) { const m = el.querySelector('#dbMsg'); if (m) m.textContent = r.reason || '已经挪到头了。'; return; } renderMod(el, d, mod); }));
    el.querySelectorAll('[data-db-bench]').forEach(b => b.addEventListener('click', () => { GAME.mut.databoard.setBenchStore(b.dataset.dbBench); renderMod(el, d, mod); }));
    // v2.82 异动派人盯着改一周：真花钱，失败原因写回看板消息处
    el.querySelectorAll('[data-db-follow]').forEach(b => b.addEventListener('click', () => { const r = GAME.mut.databoard.followAnomaly(b.dataset.dbFollow); if (r && r.ok === false) { const m = el.querySelector('#dbMsg'); if (m) m.textContent = r.reason || '这一趟暂时派不了'; return; } renderMod(el, d, mod); }));
    // v2.49 门店换新设备/全公司账目汇到一处/选址参谋（digital.js）
    if (typeof digitalHTML === 'function') { try { el.innerHTML += digitalHTML(); } catch (e) {} }
    const _dgMsg = r => { const m = el.querySelector('#dgMsg'); if (m && r && r.ok === false) m.textContent = r.reason || '这件事暂时办不了'; return !(r && r.ok === false); };
    const _founderRetry = fn => { let r = fn(null); if (r && r.ok === false && r.needFounderConfirm && typeof window !== 'undefined' && window && typeof window.confirm === 'function' && window.confirm(r.reason + '\n\n你确认亲手拍板办这件事吗？')) r = fn({ founderConfirmed: true }); return r; };
    el.querySelectorAll('[data-dg-equip]').forEach(b => b.addEventListener('click', () => { const p = String(b.dataset.dgEquip).split(':'); if (_dgMsg(GAME.mut.digital.startEquip(p[0], p[1]))) renderMod(el, d, mod); }));
    el.querySelectorAll('[data-dg-batch]').forEach(b => b.addEventListener('click', () => { if (_dgMsg(_founderRetry(o => GAME.mut.digital.startEquipBatch(b.dataset.dgBatch, null, o)))) renderMod(el, d, mod); }));
    el.querySelectorAll('[data-dg-platform]').forEach(b => b.addEventListener('click', () => { if (_dgMsg(_founderRetry(o => GAME.mut.digital.upgradePlatform(o)))) renderMod(el, d, mod); }));
    el.querySelectorAll('[data-dg-pay-arrears]').forEach(b => b.addEventListener('click', () => { if (_dgMsg(GAME.mut.digital.payArrears())) renderMod(el, d, mod); }));
    el.querySelectorAll('[data-dg-site]').forEach(b => b.addEventListener('click', () => { const c = el.querySelector('#dgSiteCity'), a = el.querySelector('#dgSiteArea'); if (_dgMsg(GAME.mut.digital.assessSite(c && c.value, a && a.value))) renderMod(el, d, mod); }));
    el.querySelectorAll('[data-dg-handoff]').forEach(b => b.addEventListener('click', () => { const r = GAME.mut.digital.siteHandoff(b.dataset.dgHandoff); const m = el.querySelector('#dgMsg'); if (m) m.textContent = (r && r.ok) ? ('已记下：' + r.city + ' · ' + r.area + '，去扩张立项时照这个商圈选。') : ((r && r.reason) || '这份报告暂时递不过去'); }));
    const _dgCity = el.querySelector('#dgSiteCity');
    if (_dgCity) _dgCity.addEventListener('change', () => { const a = el.querySelector('#dgSiteArea'); if (a && typeof dgSiteCandidates === 'function') { try { a.innerHTML = dgSiteCandidates(_dgCity.value).map(x => '<option>' + x + '</option>').join(''); } catch (e) {} } });

    // v2.50 年度经营大会（annual.js）
    if (typeof annualHTML === 'function') { try { el.innerHTML += annualHTML(); } catch (e) {} }
    const _anMsg = r => { const m = el.querySelector('#anMsg'); if (m && r && r.ok === false) m.textContent = r.reason || '这件事暂时办不了'; return !(r && r.ok === false); };
    el.querySelectorAll('[data-an-act]').forEach(b => b.addEventListener('click', () => {
      const a = String(b.dataset.anAct || ''); let r = null;
      if (a.indexOf('prepare:') === 0) r = GAME.mut.annual.prepare(a.slice(8));
      else if (a === 'hold') r = GAME.mut.annual.hold();
      else if (a === 'hold-noawards') r = GAME.mut.annual.hold({ awards: false });
      else if (a === 'cancel') r = GAME.mut.annual.cancel();
      else if (a === 'party') r = GAME.mut.annual.party();
      else if (a === 'goal') { const rv = el.querySelector('#anGoalRev'), st2 = el.querySelector('#anGoalStores'); r = GAME.mut.annual.setGoal(+(rv && rv.value), +(st2 && st2.value)); }
      if (_anMsg(r)) renderMod(el, d, mod);
    }));
    // v2.50 董事会与监事会（governance.js）
    if (typeof governanceHTML === 'function') { try { el.innerHTML += governanceHTML(); } catch (e) {} }
    const _gvMsg = r => { const m = el.querySelector('#gvMsg'); if (m && r && r.ok === false) m.textContent = r.reason || '这件事暂时办不了'; return !(r && r.ok === false); };
    const _gvBind = (sel, fn) => el.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => { if (_gvMsg(fn(b))) renderMod(el, d, mod); }));
    _gvBind('[data-gv-board]', () => GAME.mut.governance.establishBoard());
    _gvBind('[data-gv-appoint]', b => GAME.mut.governance.appointIndependent(b.dataset.gvAppoint));
    _gvBind('[data-gv-remove]', b => GAME.mut.governance.removeIndependent(b.dataset.gvRemove));
    _gvBind('[data-gv-reelect]', () => GAME.mut.governance.reelectBoard());
    _gvBind('[data-gv-meeting]', () => GAME.mut.governance.holdMeeting());
    _gvBind('[data-gv-sup]', () => GAME.mut.governance.establishSupervisory());
    _gvBind('[data-gv-check]', () => GAME.mut.governance.runCheck());
    _gvBind('[data-gv-fix]', b => GAME.mut.governance.fixFinding(b.dataset.gvFix));
    _gvBind('[data-gv-arrears]', () => GAME.mut.governance.payArrears());
    _gvBind('[data-gv-propose]', () => { const k = el.querySelector('#gvKind'), t = el.querySelector('#gvTitle'), am = el.querySelector('#gvAmount'); return GAME.mut.governance.propose(k && k.value, t && t.value, +(am && am.value)); });
    _gvBind('[data-gv-majorline]', () => { const m = el.querySelector('#gvMajorLine'); return GAME.mut.governance.proposeMajorLine(+(m && m.value)); });
    // v2.73 历次改线复盘带走：摆出来整段复制/收起照旧重渲染；下载存好了只报一句不重渲染，存不了明说并摆出同一份整段复制
    _gvBind('[data-gv-review-export]', b => GAME.mut.governance.showMajorLineReviewExport(b.dataset.gvReviewExport));
    el.querySelectorAll('[data-gv-review-download]').forEach(b => b.addEventListener('click', () => {
      const fmt = b.dataset.gvReviewDownload;
      let r = null;
      try { r = GAME.mut.governance.downloadMajorLineReview(fmt); } catch (e) {}
      if (r && r.ok) { const m = el.querySelector('#gvMsg'); if (m) m.textContent = r.note || '存好了。'; return; }
      try { GAME.mut.governance.showMajorLineReviewExport(fmt); } catch (e) {}
      renderMod(el, d, mod);
      const m2 = el.querySelector('#gvMsg');
      if (m2) m2.textContent = (r && r.reason) || '眼下这台机器存不了文件，先把历次改线复盘整段复制留底，记录本身不动。';
    }));
    // v2.50 公司做的好事（csr.js）
    if (typeof csrHTML === 'function') { try { el.innerHTML += csrHTML(); } catch (e) {} }
    const _csrMsg = r => { const m = el.querySelector('#csrMsg'); if (m && r && r.ok === false) m.textContent = r.reason || '这件事暂时办不了'; return !(r && r.ok === false); };
    const _csrBind = (sel, fn) => el.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => { if (_csrMsg(fn(b))) renderMod(el, d, mod); }));
    _csrBind('[data-csr-kitchen]', b => { const p = String(b.dataset.csrKitchen).split(':'); return GAME.mut.csr.startKitchen(p[0], p[1]); });
    _csrBind('[data-csr-kitchen-batch]', b => _founderRetry(o => GAME.mut.csr.startKitchenBatch(b.dataset.csrKitchenBatch, null, o)));
    _csrBind('[data-csr-fund-inject]', b => _founderRetry(o => GAME.mut.csr.fundInject(+b.dataset.csrFundInject, o)));
    _csrBind('[data-csr-fund-monthly]', b => GAME.mut.csr.fundSetMonthly(+b.dataset.csrFundMonthly));
    _csrBind('[data-csr-community]', b => { const p = String(b.dataset.csrCommunity).split(':'); return _founderRetry(o => GAME.mut.csr.startCommunity(p[0], p[1], +p[2], o)); });
    _csrBind('[data-csr-cert]', b => GAME.mut.csr.applyCert(b.dataset.csrCert));
    _csrBind('[data-csr-pay-arrears]', () => GAME.mut.csr.payArrears());

    // v2.52 新手引导与大目标 / 难度与节奏 / 月度经营分析（guide.js / pace.js / monthreport.js）
    if (typeof guideHTML === 'function') { try { el.innerHTML += '<div data-v252-card="guide">' + guideHTML() + '</div>'; } catch (e) {} }
    if (typeof paceHTML === 'function') { try { el.innerHTML += '<div data-v252-card="pace">' + paceHTML() + '</div>'; } catch (e) {} }
    if (typeof monthreportHTML === 'function') { try { el.innerHTML += '<div data-v252-card="monthreport">' + monthreportHTML() + '</div>'; } catch (e) {} }
    el.querySelectorAll('[data-v252-card] button').forEach(b => b.addEventListener('click', () => { setTimeout(() => renderMod(el, d, mod), 0); }));

    // v2.54 区域扩张 / 供应链金融 / 品牌出海预备（region.js / scfinance.js / overseas.js）
    if (typeof regionHTML === 'function') { try { el.innerHTML += '<div data-v254-card="region">' + regionHTML() + '</div>'; } catch (e) {} }
    if (typeof scfinanceHTML === 'function') { try { el.innerHTML += '<div data-v254-card="scfinance">' + scfinanceHTML() + '</div>'; } catch (e) {} }
    if (typeof overseasHTML === 'function') { try { el.innerHTML += '<div data-v254-card="overseas">' + overseasHTML() + '</div>'; } catch (e) {} }
    el.querySelectorAll('[data-v254-card] button').forEach(b => b.addEventListener('click', () => { setTimeout(() => renderMod(el, d, mod), 0); }));

    // v2.55 资本运作 / 风险管理（capops.js / riskmgmt.js）
    if (typeof capopsHTML === 'function') { try { el.innerHTML += '<div data-v255-card="capops">' + capopsHTML() + '</div>'; } catch (e) {} }
    if (typeof riskmgmtHTML === 'function') { try { el.innerHTML += '<div data-v255-card="riskmgmt">' + riskmgmtHTML() + '</div>'; } catch (e) {} }
    el.querySelectorAll('[data-v255-card] button').forEach(b => b.addEventListener('click', () => { setTimeout(() => renderMod(el, d, mod), 0); }));

    // v2.57 集团财务（groupfin.js）
    if (typeof groupfinHTML === 'function') { try { el.innerHTML += '<div data-v257-card="groupfin">' + groupfinHTML() + '</div>'; } catch (e) {} }
    el.querySelectorAll('[data-v257-card] button').forEach(b => b.addEventListener('click', () => { setTimeout(() => renderMod(el, d, mod), 0); }));

    // v2.59 税务申报（taxfile.js）：办不了时把原因说给老板听，办完重渲染本页
    if (typeof taxfileHTML === 'function') { try { el.innerHTML += '<div data-v259-card="taxfile">' + taxfileHTML() + '</div>'; } catch (e) {} }

    // v2.60 集团战略峰会（summit.js）
    if (typeof summitHTML === 'function') { try { el.innerHTML += '<div data-v260-card="summit">' + summitHTML() + '</div>'; } catch (e) {} }
    el.querySelectorAll('[data-v260-card] button').forEach(b => b.addEventListener('click', () => { setTimeout(() => renderMod(el, d, mod), 0); }));
    /* v3.17 B 组：上面几张卡的按钮办不成要说原因（税务卡已有同款） */
    _hqCardMsgWrap(['guide', 'pace', 'monthreport', 'region', 'scfinance', 'overseas', 'capops', 'riskmgmt', 'groupfin', 'summit']);
    try {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.taxfile) {
        ['fileWithholding', 'prepayQuarter', 'annualSettle', 'hireAdvisor', 'applySuggestion'].forEach(k => {
          const fn = GAME.mut.taxfile[k];
          if (typeof fn === 'function' && !fn._v259Msg) {
            const wrapped = function () {
              const r = fn.apply(this, arguments);
              if (r && r.ok === false && r.reason && typeof toastMsg === 'function') toastMsg('⚠ ' + r.reason);
              return r;
            };
            wrapped._v259Msg = true;
            GAME.mut.taxfile[k] = wrapped;
          }
        });
      }
    } catch (e) {}
    el.querySelectorAll('[data-v259-card] button').forEach(b => b.addEventListener('click', () => { setTimeout(() => renderMod(el, d, mod), 0); }));

    // Wire interactions
    const _capMsg = function (txt, color) { const m = (typeof $ === 'function') ? $('#ceoCapMsg') : null; if (m) { if (color) m.style.color = color; m.textContent = txt; } };
    const borrowFn = amt => {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && GAME.mut.money.borrowOp385) {
        GAME.mut.money.borrowOp385(amt);
        renderMod(el, d, mod);
        _capMsg('✔ 已获批银行授信放款 ' + _fmtC(amt) + '（年利率 3.85%），可用现金已增加。');
      }
    };
    const _b20 = (typeof $ === 'function') ? $('#ceoBorrow20') : null; if (_b20) _b20.addEventListener('click', () => borrowFn(200000));
    const _b50 = (typeof $ === 'function') ? $('#ceoBorrow50') : null; if (_b50) _b50.addEventListener('click', () => borrowFn(500000));
    const _r20 = (typeof $ === 'function') ? $('#ceoRepay20') : null; if (_r20) _r20.addEventListener('click', () => {
      if (_loanNow() <= 0) { _capMsg('当前无待还银行贷款。', '#F5C86B'); return; }
      const amt = Math.min(200000, _loanNow());
      if (_cashNow() < amt) { _capMsg('⚠ 可用现金不足 ' + _fmtC(amt) + '。', '#FF9D9D'); return; }
      if (typeof GAME === 'undefined' || !GAME.mut || !GAME.mut.money || typeof GAME.mut.money.repay !== 'function') return;
      GAME.mut.money.repay(amt);
      renderMod(el, d, mod);
      _capMsg('✔ 已提前归还贷款 ' + _fmtC(amt) + '，年利息支出进一步降低。');
    });
    el.querySelectorAll('[data-ceo-ok]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.ceoOk, 'approve', 'CEO 办公室终审同意'); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-no]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.ceoNo, 'reject', 'CEO 办公室暂缓驳回'); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-ex]').forEach(b => b.addEventListener('click', () => {
      if (typeof execAppr === 'function') {
        /* v2.65：退居二线时大事先拦下请老板确认，亲手点确认才划款 */
        let r = execAppr(+b.dataset.ceoEx);
        if (r && !r.ok && r.needFounderConfirm) {
          let yes = false;
          try { yes = typeof window !== 'undefined' && window && typeof window.confirm === 'function'
            ? !!window.confirm(r.reason + '\n\n你确认亲手拍板办这件事吗？') : false; } catch (e) {}
          if (yes) execAppr(+b.dataset.ceoEx, { founderConfirmed: true });
        }
      }
      renderMod(el, d, mod);
    }));
    el.querySelectorAll('[data-ceo-fl]').forEach(b => b.addEventListener('click', () => { const fl = flags[+b.dataset.ceoFl]; if (fl && fl.act) fl.act(); }));
    el.querySelectorAll('[data-ceo-sup]').forEach(b => b.addEventListener('click', () => {
      const fl = flags[+b.dataset.ceoSup];
      if (fl && typeof XTASK !== 'undefined') { XTASK.unshift({ name: 'CEO 督办：' + fl.tx, dept: fl.dept, owner: (typeof leadName === 'function' && typeof deptByName === 'function') ? leadName(deptByName(fl.dept)) : '', due: (typeof gDay !== 'undefined' ? gDay : 0) + 2, pr: 0 }); if (typeof toastMsg === 'function') toastMsg('已向「' + fl.dept + '」下发重点督办'); renderMod(el, d, mod); }
    }));
    const _dirSend = (typeof $ === 'function') ? $('#ceoDirSend') : null; if (_dirSend) _dirSend.addEventListener('click', () => {
      const txt = ($('#ceoDirTxt').value || '').trim(), dpName = $('#ceoDirDept').value;
      if (!txt) { if (typeof toastMsg === 'function') toastMsg('请输入指令内容'); return; }
      if (typeof XTASK !== 'undefined') XTASK.unshift({ name: 'CEO 指令：' + txt, dept: dpName, owner: (typeof leadName === 'function' && typeof deptByName === 'function') ? leadName(deptByName(dpName)) : '', due: (typeof gDay !== 'undefined' ? gDay : 0) + 3, pr: 0 });
      if (typeof feedAdd === 'function') feedAdd('CEO 办公室', '创始人', '向 ' + dpName + ' 下发重点指令：「' + txt + '」', '决策');
      if (typeof toastMsg === 'function') toastMsg('✔ 已下发指令至 ' + dpName);
      renderMod(el, d, mod);
    });
    el.querySelectorAll('[data-ceo-tk]').forEach(b => b.addEventListener('click', () => {
      const tk = tasks[+b.dataset.ceoTk];
      if (tk) { if (typeof urgeTask === 'function') urgeTask(tk); else if (typeof toastMsg === 'function') toastMsg('这件先记下了，等负责人回话。'); renderMod(el, d, mod); }
    }));
    el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => {
      const target = deptById(tr.dataset.ceoDp);
      if (target) {
        curDept = target;
        var _B = (typeof $ === 'function') ? $('#sheetBody') : null;
        if (_B && typeof deptWorkbench === 'function') deptWorkbench(_B, target, 0);
      }
    }));
    return;
  }
  if (mod.sp === 'bankfin') {
    if (typeof bankFinanceHome === 'function') { bankFinanceHome(el, null, d); return; }
    el.innerHTML = '<h4>银行与融资</h4><div style="font-size:12px;color:var(--mut);font-weight:700">银行那边的账还没送到，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'credit') {
    if (typeof creditCenterHome === 'function') { creditCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>企业信用</h4><div style="font-size:12px;color:var(--mut);font-weight:700">信用账本还没就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'hrcontract') {
    if (typeof hrContractHTML === 'function') {
      el.innerHTML = '<h4>招聘与编制</h4>' + hrContractHTML();
      if (typeof hrContractBind === 'function') {
        hrContractBind(el, function () { renderMod(el, d, mod); });
      }
      return;
    }
    el.innerHTML = '<h4>招聘与编制</h4><div style="font-size:12px;color:var(--mut);font-weight:700">人事名单还没送到，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'scmops') {
    scmOpsTick();
    el.innerHTML = scmOpsHTML();
    scmOpsBind(el, function () { renderMod(el, d, mod); });
    return;
  }
  if (mod.sp === 'finpay') {
    el.innerHTML = finPayHTML();
    finPayBind(el, function () { renderMod(el, d, mod); });
    return;
  }
  if (mod.sp === 'kitchen') {
    if (typeof kitchenCenterHome === 'function') { kitchenCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>中央厨房</h4><div style="font-size:12px;color:var(--mut);font-weight:700">厂里的事还没理顺，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'member') {
    if (typeof memberCenterHome === 'function') { memberCenterHome(el, d, mod); return; }
    el.innerHTML = '<h4>会员运营</h4><div style="font-size:12px;color:var(--mut);font-weight:700">会员账本还没就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'acquire') {
    if (typeof acqMarketHome === 'function') { acqMarketHome(el, null, d); return; }
    el.innerHTML = '<h4>并购与转让市场</h4><div style="font-size:12px;color:var(--mut);font-weight:700">近期没有合适的转让标的，过些日子再来看看。</div>';
    return;
  }
  if (mod.sp === 'franchise') {
    if (typeof franchiseCenterHome === 'function') { franchiseCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>加盟事业</h4><div style="font-size:12px;color:var(--mut);font-weight:700">加盟这摊事还没就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'franchiseInspect') {
    var _fst = (typeof franchiseState === 'function') ? franchiseState() : null;
    var _fstores = (_fst && _fst.stores) || [];
    el.innerHTML = '<h4>加盟店巡店</h4>' + (_fstores.length ? '<table class="pl"><tr><th>加盟店</th><th>加盟商</th><th class="r">巡店均分</th><th>状态</th><th class="r"></th></tr>' + _fstores.map(function (s) { return '<tr><td>' + s.name + '</td><td>' + (s.partnerName || '') + '</td><td class="r">' + (s.inspectCount ? s.inspectAvg : '还没巡过店') + '</td><td>' + (s.state || '') + '</td><td class="r"><button class="actBtn" data-fr-inspect="' + s.id + '">巡店</button></td></tr>'; }).join('') + '</table>' : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有加盟店开业，巡店等第一家店开起来再开始。</div>');
    el.querySelectorAll('[data-fr-inspect]').forEach(function (b) { b.addEventListener('click', function () { try { GAME.mut.franchise.inspect(b.getAttribute('data-fr-inspect')); } catch (e) {} renderMod(el, d, mod); }); });
    return;
  }
  if (mod.sp === 'franchiseLegal') {
    if (typeof franchiseLegalHome === 'function') { franchiseLegalHome(el, null, d); return; }
    var _lst = (typeof franchiseState === 'function') ? franchiseState() : null;
    if (!_lst) { el.innerHTML = '<h4>特许合同与备案</h4><div style="font-size:12px;color:var(--mut);font-weight:700">加盟这摊事还没就绪，稍后再看。</div>'; return; }
    var _dep = 0; var _deps = _lst.deposits || {}; Object.keys(_deps).forEach(function (k) { _dep += (typeof _deps[k] === 'number' ? _deps[k] : ((_deps[k] && _deps[k].balance) || 0)); });
    var _candName = function (p) { var c = (_lst.candidates || []).find(function (x) { return x.id === p.candId; }); return c ? c.name : (p.partnerName || ''); };
    el.innerHTML = '<h4>特许合同与备案</h4>' +
      '<div class="kvR"><span>特许经营备案</span><b>' + (_lst.filed ? '已备案 · ' + fmtDate(_lst.filedDay) : '还没备案') + '</b></div>' +
      '<div class="kvR"><span>保证金专户余额</span><b>' + fmt(_dep) + '</b></div>' +
      '<h4 style="margin-top:12px">合同台账</h4>' + ((_lst.partners || []).length ? '<table class="pl"><tr><th>合同号</th><th>加盟商</th><th class="r">签约日</th><th class="r">合同期</th></tr>' + _lst.partners.map(function (p) { return '<tr><td>' + (p.contractId || p.id) + '</td><td>' + _candName(p) + '</td><td class="r">' + (p.signedDay ? fmtDate(p.signedDay) : '—') + '</td><td class="r">' + (p.termYears ? p.termYears + ' 年' : '—') + '</td></tr>'; }).join('') + '</table>' : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有签约的加盟商。</div>') +
      '<h4 style="margin-top:12px">加盟纠纷</h4>' + ((_lst.disputes || []).length ? _lst.disputes.map(function (x) { return '<div class="kvR"><span>' + (x.title || x.name || '纠纷') + '</span><b>' + (x.state || '') + '</b></div>'; }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有加盟纠纷。</div>');
    return;
  }
  if (mod.sp === 'brands') {
    if (typeof brandsCenterHome === 'function') { brandsCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>集团的品牌</h4><div style="font-size:12px;color:var(--mut);font-weight:700">店里正忙着，稍后再来定品牌的事。</div>';
    return;
  }
  if (mod.sp === 'valuation') {
    if (typeof valRenderReportPage === 'function') { valRenderReportPage(el, d, mod); return; }
    el.innerHTML = '<h4>企业估值</h4><div style="font-size:12px;color:var(--mut);font-weight:700">估值报告尚未就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'dishes') {
    if (typeof dishWorkbenchHome === 'function') { dishWorkbenchHome(el, d, mod); return; }
    if (typeof dishPanelHTML === 'function') { el.innerHTML = dishPanelHTML(); return; }
    el.innerHTML = '<h4>菜品研发</h4><div style="font-size:12px;color:var(--mut);font-weight:700">研发组还没组起来，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'finreport') {
    // SIM V2 阶段 4（财务真实化）：总表只读 finance 月度快照 + 总账 journalDaily 拼月，
    // 上线前月份按 cashHistory 日汇总回填并标「估算」；无账目的月份不编数、显示「—」。
    // 全局量全部 typeof 守卫，沙箱里缺失时用 fallback，不抛错。
    const _fmt = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const _cash = (typeof GAME_CASH !== 'undefined') ? GAME_CASH : 0;
    const _loan = (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : 0;
    const _stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const curYm = (typeof SIM !== 'undefined' && SIM._taxYm) ? SIM._taxYm(SIM.day) : { y: 2026, m: 12, q: 4 };
    const curYmStr = curYm.y + '-' + String(curYm.m).padStart(2, '0');
    let mode = el.dataset.frMode || 'month';
    let winDays = +(el.dataset.frDays || 30);
    el.innerHTML = '<div id="finRepWrap">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">' +
        '<h4 style="margin:0" id="frTitle">' + curYm.y + '年经营总表</h4>' +
        '<div style="margin-left:auto;display:flex;gap:6px"><button class="actBtn" id="frBtnM">月度总表</button><button class="actBtn blue" id="frBtnY">年度总表</button></div>' +
      '</div>' +
      '<div id="frLiveKpis" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px"></div>' +
      '<div id="frCostBox" style="margin-bottom:10px"></div>' +
      '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:10px 12px;margin-bottom:10px">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
          '<b style="font-size:12.5px;color:#FFD98A">现金流与日均经营趋势</b>' +
          '<div id="frDaysBtns" style="margin-left:auto;display:flex;gap:4px">' + [7, 15, 30, 60, 90].map(d0 => '<button class="actBtn ' + (d0 === winDays ? '' : 'blue') + '" data-frd="' + d0 + '" style="padding:3px 8px;font-size:11px">' + d0 + '天</button>').join('') + '</div>' +
        '</div>' +
        '<div id="frRangeMetrics" style="display:flex;gap:16px;font-size:11.5px;color:var(--mut);font-weight:700;margin-bottom:6px;flex-wrap:wrap"></div>' +
        '<div id="frCashChart" style="height:175px"></div>' +
      '</div>' +
      '<div id="frSummaryTbl" style="max-height:220px;overflow:auto;margin-bottom:10px"></div>' +
      '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:10px 12px">' +
        '<div style="display:flex;align-items:center;margin-bottom:6px"><b style="font-size:12.5px;color:#FFD98A" id="frStoreTitle">单店损益表</b><span style="margin-left:auto;font-size:11px;color:var(--mut)">点击门店可看详情</span></div>' +
        '<div id="frStoreTbl" style="max-height:220px;overflow:auto"></div>' +
      '</div>' +
    '</div>';

    /* v2.1 回看主入口（REPLAY-SPLICE.md §3.1 退化形态：总表是按月行、无按日行表，故放单个入口按钮 + 日期列表）。 */
    if (typeof REPLAYUI !== 'undefined' && REPLAYUI.dayListButtonHTML) { try { var _frBtnM = document.getElementById('frBtnM'); if (_frBtnM) { _frBtnM.insertAdjacentHTML('beforebegin', REPLAYUI.dayListButtonHTML()); var _frRb = _frBtnM.previousElementSibling; if (_frRb) _frRb.className = 'actBtn blue'; } } catch (e) {} }

    let _frChart = null;
    const updateFinReport = () => {
      if (!document.getElementById('finRepWrap')) return;
      el.dataset.frMode = mode; el.dataset.frDays = String(winDays);
      $('#frBtnM').className = 'actBtn ' + (mode === 'month' ? '' : 'blue');
      $('#frBtnY').className = 'actBtn ' + (mode === 'year' ? '' : 'blue');
      $('#frDaysBtns').querySelectorAll('button').forEach(b => { b.className = 'actBtn ' + (+b.dataset.frd === winDays ? '' : 'blue'); });
      $('#frTitle').textContent = curYm.y + '年' + (mode === 'month' ? '月度经营总表' : '年度经营总表（分季）');

      const fmtWC = v => (v == null ? '—' : '¥' + (v / 1000000).toFixed(1) + '万'); // 分 → 万元展示
      const months = (typeof finLedgerMonths === 'function') ? finLedgerMonths(curYm.y, curYmStr) : [];
      const dataMonths = months.filter(r => r.source !== 'empty');
      const curM = months.find(r => r.isCur) || null;
      const tot = dataMonths.reduce((a, r) => ({ revC: a.revC + (r.revC || 0), netC: a.netC + (r.netC || 0) }), { revC: 0, netC: 0 });
      const hasEst = dataMonths.some(r => r.source === 'estimate');
      const liveTodayRev = (typeof SIM !== 'undefined' && SIM.today) ? (SIM.today.rev || 0) : 0;
      const lastSet = (typeof SIM !== 'undefined' && SIM.lastSettle) ? SIM.lastSettle : null;

      // 1) Live KPIs（营收累计读总账营收科目，逐分对齐）
      const cumRevC = (typeof finTotalRevC === 'function') ? finTotalRevC() : 0;
      $('#frLiveKpis').innerHTML = [
        ['有档案门店今日实时营收（' + _stores.length + '家）', _fmt(liveTodayRev), lastSet ? ('昨日全国' + (typeof GAME_STORES !== 'undefined' ? GAME_STORES : 68) + '店实收 ' + _fmt(lastSet.rev)) : '今日尚未结算'],
        ['本月净利（按账目）', curM && curM.netC != null ? fmtWC(curM.netC) : '—', curM && curM.netC != null ? ('净利率 ' + curM.rate + '%' + (curM.source === 'estimate' ? ' · 估算' : ' · 已记 ' + curM.days + ' 天')) : '本月账目还没产生'],
        ['可用现金余额', _fmt(_cash), '贷款余额 ' + _fmt(_loan)],
        ['累计营收（全店开业至今）', (typeof v377CumYuan === 'function' && v377CumYuan(cumRevC, (typeof SIM !== 'undefined' && SIM.today) ? SIM.today.rev : 0, (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX.reduce(function(n,x){return n+(x&&x.revTotal>0?x.revTotal:0)},0) : 0, (typeof v377OpeningHistYuan === 'function') ? v377OpeningHistYuan() : 0) > 0) ? fmtWC(v377CumYuan(cumRevC, (typeof SIM !== 'undefined' && SIM.today) ? SIM.today.rev : 0, (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX.reduce(function(n,x){return n+(x&&x.revTotal>0?x.revTotal:0)},0) : 0, (typeof v377OpeningHistYuan === 'function') ? v377OpeningHistYuan() : 0) * 100) : (cumRevC > 0 ? fmtWC(cumRevC) : '—'), '年度已入账净利 ' + (dataMonths.length ? fmtWC(tot.netC) : '—') + (hasEst ? '（含估算月份）' : '')],
      ].map(k => '<div class="kpiS glass" style="padding:7px 10px"><div class="l">' + k[0] + '</div><div class="v" style="font-size:16px">' + k[1] + '</div><div class="d">' + k[2] + '</div></div>').join('');

      // 2) 本月成本结构（只用当月真实账目列；缺列不显示，不拿比例凑数）
      if (curM && curM.revC != null && curM.foodC != null) {
        const costItems = [
          ['食材采购', curM.foodC, '#FF9D5C'],
          ['人力与五险一金', curM.laborC, '#53B7F5'],
          ['房租物业', curM.rentC, '#F5C86B'],
          ['水电与配送等运营', (curM.utilC || 0) + (curM.otherC || 0), '#7BC98F'],
          ['税费', curM.taxC, '#C3A6E0'],
        ];
        $('#frCostBox').innerHTML = '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:8px 12px"><div style="font-size:12px;font-weight:900;color:#FFD98A;margin-bottom:5px">本月成本结构（占本月营收 ' + fmtWC(curM.revC) + ' 比例）' + (curM.source === 'estimate' ? ' · 估算' : '') + '</div>' +
          costItems.map(c => {
            const pct = curM.revC > 0 ? +(c[1] / curM.revC * 100).toFixed(1) : 0;
            return '<div class="staffBar" style="padding:2.5px 0"><span class="sn" style="width:120px">' + c[0] + '</span><span class="bar2"><i style="width:' + Math.min(100, pct * 2) + '%;background:' + c[2] + '"></i></span><span style="width:116px;text-align:right;color:#EAF2FB">' + fmtWC(c[1]) + ' · ' + pct + '%</span></div>';
          }).join('') + '</div>';
      } else {
        $('#frCostBox').innerHTML = '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:8px 12px"><div style="font-size:12px;color:var(--mut);font-weight:700">本月成本明细还没入账，等当月账目产生后再看。</div></div>';
      }

      // 3) 现金流趋势图 + 区间统计（只画有账目的日子，缺日不补）
      const series = (typeof finLedgerDailySeries === 'function') ? finLedgerDailySeries(winDays) : [];
      if (series.length) {
        let sumRev = 0, sumProf = 0, peakProf = -Infinity, peakLabel = '—';
        series.forEach(r => { sumRev += r.revC; sumProf += r.profitC; if (r.profitC > peakProf) { peakProf = r.profitC; peakLabel = r.label; } });
        const n = series.length;
        $('#frRangeMetrics').innerHTML = '<span>区间日均营收 <b style="color:#FFF3D6">' + _fmt(Math.round(sumRev / n / 100)) + '</b></span><span>区间日均净利 <b style="color:#7BC98F">' + _fmt(Math.round(sumProf / n / 100)) + '</b></span><span>单日净利峰值 <b style="color:#FFD98A">' + _fmt(Math.round(peakProf / 100)) + '（' + peakLabel + '）</b></span>' + (n < winDays ? '<span style="color:#F5C86B">账目共 ' + n + ' 天，更早的日子没有留下账目</span>' : '');
        const opt = {
          tooltip: { trigger: 'axis', formatter: ps => { const r0 = (ps && ps[0]) ? series[ps[0].dataIndex] : null; let s = (r0 ? r0.label : ''); (ps || []).forEach(p => { s += '<br/>' + p.marker + p.seriesName + '：' + _fmt(Math.round(p.value / 100)); }); return s; } },
          legend: { textStyle: { color: '#A9BCD2', fontSize: 11 }, top: 0 },
          grid: { left: 52, right: 52, top: 28, bottom: 24 },
          xAxis: { type: 'category', data: series.map(x => x.label), axisLabel: { color: '#8FA6BE', fontSize: 10 }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } } },
          yAxis: [
            { type: 'value', name: '现金', axisLabel: { color: '#8FA6BE', fontSize: 10, formatter: v => (v / 1000000).toFixed(0) + '万' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
            { type: 'value', name: '日净利', axisLabel: { color: '#8FA6BE', fontSize: 10, formatter: v => (v / 1000000).toFixed(1) + '万' }, splitLine: { show: false } }
          ],
          series: [
            { name: '可用现金', type: 'line', smooth: true, showSymbol: false, data: series.map(x => x.cashC), itemStyle: { color: '#F5C86B' }, areaStyle: { color: 'rgba(245,200,107,.14)' } },
            { name: '单日净利', type: 'bar', yAxisIndex: 1, data: series.map(x => x.profitC), itemStyle: { color: '#53B7F5', borderRadius: [3, 3, 0, 0] } }
          ]
        };
        if (typeof mountChart === 'function') {
          if (_frChart && !_frChart.isDisposed()) { _frChart.setOption(opt, true); }
          else { mountChart('#frCashChart', opt, c => { _frChart = c; }); }
        }
      } else {
        // 空区间也要随窗口变化：写明是哪个区间、账本里一共留了多少天账目；
        // 若此前画过图，先清掉旧图，避免旧图配新文案误导。
        if (_frChart && !_frChart.isDisposed() && typeof _frChart.clear === 'function') { try { _frChart.clear(); } catch (e) {} }
        var _daySet = {};
        try {
          var _ms0 = (typeof finMoneyState === 'function') ? finMoneyState() : null;
          if (_ms0 && _ms0.journalDaily) Object.keys(_ms0.journalDaily).forEach(function (k) { _daySet[+k] = 1; });
          if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) SIM.cashHistory.forEach(function (h) { if (h && typeof h.day === 'number') _daySet[h.day] = 1; });
        } catch (e) {}
        var _totDays = Object.keys(_daySet).length;
        $('#frRangeMetrics').innerHTML = '<span style="color:#F5C86B">近 ' + winDays + ' 天暂无逐日账目' + (_totDays > 0 ? '（账本里共有 ' + _totDays + ' 天账目，换更大的区间试试）' : '') + '，趋势图等有账目后再看。</span>';
      }

      // 4) 月度 / 年度汇总表（只列有账目的月份；估算月份逐行标注）
      const srcPill = r => (r.isCur ? ' <span class="pill mid">当期</span>' : '') + (r.source === 'estimate' ? ' <span class="pill warn">估算</span>' : '');
      const cell = v => '<td class="r">' + fmtWC(v) + '</td>';
      const rowHtml = (label, r) => '<tr' + (r.isCur ? ' style="background:rgba(240,154,31,.12)"' : '') + '><td>' + label + srcPill(r) + '</td>' + cell(r.revC) + cell(r.foodC) + cell(r.laborC) + cell(r.opsC) + cell(r.taxC) + '<td class="r" style="color:' + (r.netC == null ? '' : (r.netC >= 0 ? '#7BC98F' : '#FF9D9D')) + ';font-weight:800">' + fmtWC(r.netC) + '</td><td class="r">' + (r.revC ? r.rate + '%' : '—') + '</td></tr>';
      let rowsHtml = '', totRow = null;
      if (mode === 'month') {
        rowsHtml = dataMonths.map(r => rowHtml(curYm.y + '年' + r.m + '月', r)).join('');
        if (curM && curM.source === 'empty') rowsHtml += '<tr style="background:rgba(240,154,31,.12)"><td>' + curYm.y + '年' + curM.m + '月 <span class="pill mid">当期</span></td><td class="r" colspan="7" style="text-align:left;color:var(--mut)">本月账目还没产生</td></tr>';
      } else {
        const quarters = [0, 1, 2, 3].map(qi => {
          const qs = dataMonths.filter(r => Math.floor((r.m - 1) / 3) === qi);
          if (!qs.length) return null;
          const sum = f => qs.every(r => r[f] != null) ? qs.reduce((a, r) => a + r[f], 0) : null;
          const q = { revC: sum('revC'), foodC: sum('foodC'), laborC: sum('laborC'), opsC: sum('opsC'), taxC: sum('taxC'), netC: sum('netC'), source: qs.some(r => r.source === 'estimate') ? 'estimate' : 'journal', isCur: qs.some(r => r.isCur) };
          q.rate = q.revC > 0 ? +(q.netC / q.revC * 100).toFixed(1) : 0;
          return { label: curYm.y + '年 Q' + (qi + 1), q };
        }).filter(Boolean);
        rowsHtml = quarters.map(x => rowHtml('<b>' + x.label + '</b>', x.q)).join('');
      }
      if (dataMonths.length) {
        const sumY = f => dataMonths.every(r => r[f] != null) ? dataMonths.reduce((a, r) => a + r[f], 0) : null;
        totRow = { revC: sumY('revC'), foodC: sumY('foodC'), laborC: sumY('laborC'), opsC: sumY('opsC'), taxC: sumY('taxC'), netC: sumY('netC') };
      }
      const note = '<div class="cpNote" style="margin-bottom:4px">' + (hasEst ? '带「估算」的月份是公司早年账目：当时只留下每日营收与盈亏，明细按月归拢，金额供参考；' : '') + '其余月份按当月账目逐笔归拢，只列已有账目的月份。</div>';
      $('#frSummaryTbl').innerHTML = note + '<table class="pl"><tr><th>期间</th><th class="r">营业收入</th><th class="r">食材</th><th class="r">人力</th><th class="r">房租运营</th><th class="r">税费</th><th class="r">净利润</th><th class="r">净利率</th></tr>' + rowsHtml + (totRow ? '<tr class="tot"><td>已入账合计</td>' + cell(totRow.revC) + cell(totRow.foodC) + cell(totRow.laborC) + cell(totRow.opsC) + cell(totRow.taxC) + '<td class="r">' + fmtWC(totRow.netC) + '</td><td class="r">' + (totRow.revC > 0 ? (totRow.netC / totRow.revC * 100).toFixed(1) + '%' : '—') + '</td></tr>' : '') + '</table>';

      // 5) 单店损益表（读昨日结算的逐店实数；没有结算时只列今日营收，成本不编数）
      const perStore = (lastSet && Array.isArray(lastSet.perStore)) ? lastSet.perStore : null;
      $('#frStoreTitle').textContent = perStore ? '单店损益表（昨日结算）' : '单店损益表（今日进行中）';
      const stRows = _stores.map(s => {
        const ps = perStore ? perStore.find(x => x.store === s.name) : null;
        const fl = (typeof SIM !== 'undefined' && SIM.flowState) ? SIM.flowState(s) : null;
        const revShow = ps ? ps.rev : (fl && fl.todayRev > 0 ? fl.todayRev : (s.revenue || 0));
        const foodS = ps ? ps.food : null, rentLabS = ps ? (ps.rent + ps.labor) : null, profS = ps ? ps.profit : null;
        const rateS = ps && revShow > 0 ? +(profS / revShow * 100).toFixed(1) : null;
        return '<tr data-fr-sid="' + s.id + '" style="cursor:pointer"><td><b>' + s.name + '</b> <span style="font-size:10.5px;color:var(--mut)">' + (s.status || '营业中') + '</span></td><td class="r" style="color:#FFE9AD">' + _fmt(revShow) + '</td><td class="r">' + (foodS == null ? '—' : _fmt(foodS)) + '</td><td class="r">' + (rentLabS == null ? '—' : _fmt(rentLabS)) + '</td><td class="r" style="color:' + (profS == null ? '' : (profS >= 0 ? '#7BC98F' : '#FF9D9D')) + ';font-weight:800">' + (profS == null ? '—' : _fmt(profS)) + '</td><td class="r">' + (rateS == null ? '—' : rateS + '%') + '</td><td class="r"><button class="actBtn" style="padding:2px 7px;font-size:11px">详情</button></td></tr>';
      }).join('');
      $('#frStoreTbl').innerHTML = '<table class="pl"><tr><th>门店</th><th class="r">' + (perStore ? '昨日营收' : '今日营收') + '</th><th class="r">食材</th><th class="r">房租+人工</th><th class="r">净利</th><th class="r">净利率</th><th></th></tr>' + stRows + '</table>';
      $('#frStoreTbl').querySelectorAll('[data-fr-sid]').forEach(tr => tr.addEventListener('click', () => {
        if (typeof window !== 'undefined' && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(+tr.dataset.frSid);
      }));
    };

    $('#frBtnM').addEventListener('click', () => { mode = 'month'; updateFinReport(); });
    $('#frBtnY').addEventListener('click', () => { mode = 'year'; updateFinReport(); });
    $('#frDaysBtns').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { winDays = +b.dataset.frd; updateFinReport(); }));
    if (typeof window !== 'undefined') window.__refreshFinReport = updateFinReport;
    updateFinReport();
    return;
  }
  if (mod.sp === 'benefits') {
    if (typeof SIM === 'undefined' || typeof SIM.calcPayrollSummary !== 'function') { el.innerHTML = '<h4>五险一金与企业年金</h4><div class="cpNote">薪酬账还没算出来，稍后再看。</div>'; return; }
    const cfg = SIM.benefits, sum = SIM.calcPayrollSummary();
    const fundPct = Math.round(cfg.fundRate * 100);
    const annCorpPct = Math.round(cfg.annuityCorpRate * 100);
    const annEmpPct = Math.round(cfg.annuityEmpRate * 100);
    el.innerHTML = '<h4>五险一金与企业年金 · 社保基数 ¥5,500–¥28,000（由财务管理中心核算发放）</h4>' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0">' +
      '<label style="font-size:12px;color:var(--mut);font-weight:700">住房公积金（双边）<select id="hrFundRate" style="margin-left:4px;background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit">' + [5,6,7,8,9,10,11,12].map(p => '<option value="' + (p/100) + '"' + (p === fundPct ? ' selected' : '') + '>' + p + '% + ' + p + '%</option>').join('') + '</select></label>' +
      '<label style="font-size:12px;color:var(--mut);font-weight:700">企业年金·单位 <select id="hrAnnCorp" style="margin-left:4px;background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit">' + [0,1,2,3,4,5,6,8].map(p => '<option value="' + (p/100) + '"' + (p === annCorpPct ? ' selected' : '') + '>' + p + '%</option>').join('') + '</select></label>' +
      '<label style="font-size:12px;color:var(--mut);font-weight:700">企业年金·个人 <select id="hrAnnEmp" style="margin-left:4px;background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit">' + [0,1,2,3,4].map(p => '<option value="' + (p/100) + '"' + (p === annEmpPct ? ' selected' : '') + '>' + p + '%</option>').join('') + '</select></label>' +
      '<button class="actBtn blue" id="hrGoFin" style="margin-left:auto">去财务核发 →</button></div>' +
      '<table class="pl"><tr><th>项目</th><th>单位比例 / 个人比例</th><th class="r">单位月承担</th><th class="r">个人月代扣</th></tr>' +
      '<tr><td>法定五险（养老15/8 · 医疗含生育6.85/2 · 失业0.8/0.2 · 工伤0.2/0）</td><td>22.85% / 10.20%</td><td class="r">' + fmt(sum.insCorp) + '</td><td class="r">' + fmt(sum.insEmp) + '</td></tr>' +
      '<tr><td>住房公积金（自定义）</td><td>' + fundPct + '% / ' + fundPct + '%</td><td class="r">' + fmt(sum.fundCorp) + '</td><td class="r">' + fmt(sum.fundEmp) + '</td></tr>' +
      '<tr><td>企业年金（自定义）</td><td>' + annCorpPct + '% / ' + annEmpPct + '%</td><td class="r">' + fmt(sum.annCorp) + '</td><td class="r">' + fmt(sum.annEmp) + '</td></tr>' +
      '<tr class="tot"><td>月度合计（' + sum.count + ' 人 · 应发 ' + fmt(sum.gross) + '）</td><td>员工实发 ' + fmt(sum.netPay) + '</td><td class="r">' + fmt(sum.corpExtra) + '</td><td class="r">' + fmt(sum.empDeduct) + '</td></tr></table>';
    $('#hrFundRate').addEventListener('change', e => { cfg.fundRate = +e.target.value; renderMod(el, d, mod); });
    $('#hrAnnCorp').addEventListener('change', e => { cfg.annuityCorpRate = +e.target.value; renderMod(el, d, mod); });
    $('#hrAnnEmp').addEventListener('change', e => { cfg.annuityEmpRate = +e.target.value; renderMod(el, d, mod); });
    $('#hrGoFin').addEventListener('click', () => { if (typeof openWorkbenchMod === 'function') openWorkbenchMod('fin', 'payroll'); });
    return;
  }
  if (mod.sp === 'payroll') {
    if (typeof SIM === 'undefined' || typeof SIM.calcPayrollSummary !== 'function') { el.innerHTML = '<h4>薪酬与五险一金核发</h4><div class="cpNote">薪酬账还没算出来，稍后再看。</div>'; return; }
    const sum = SIM.calcPayrollSummary(), cfg = SIM.benefits;
    el.innerHTML = '<h4>薪酬与五险一金核发 · 本月总部用工支出 ' + fmt(sum.totalCost) + '</h4>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700">只算总部名册上的人，门店员工的工资不在这张单里。</div>' +
      '<div class="kvR"><span>在职人数 / 应发工资总额</span><b>' + sum.count + ' 人 · ' + fmt(sum.gross) + '</b></div>' +
      '<div class="kvR"><span>个人代扣（五险 ' + fmt(sum.insEmp) + ' + 公积金 ' + fmt(sum.fundEmp) + ' + 年金 ' + fmt(sum.annEmp) + '）</span><b style="color:#FF9D9D">−' + fmt(sum.empDeduct) + '</b></div>' +
      '<div class="kvR"><span>员工实发到手总额</span><b style="color:#7BC98F">' + fmt(sum.netPay) + '</b></div>' +
      '<div class="kvR"><span>企业承担（五险 ' + fmt(sum.insCorp) + ' + 公积金 ' + fmt(sum.fundCorp) + ' + 年金 ' + fmt(sum.annCorp) + '）</span><b style="color:#FFD98A">' + fmt(sum.corpExtra) + '</b></div>' +
      '<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><button class="actBtn" id="finBtnPay">提前核发本月薪酬（' + fmt(sum.totalCost) + '）</button><span style="font-size:11.5px;color:var(--mut)">累计已核发 ' + fmt(cfg.paidTotal) + '</span></div>' +
      '<div id="finPayMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    $('#finBtnPay').addEventListener('click', () => {
      const r = SIM.disbursePayroll();
      if (!r.ok) { $('#finPayMsg').style.color = '#FF9D9D'; $('#finPayMsg').textContent = '⚠ ' + r.reason + (Number.isFinite(r.need) ? '（需 ' + fmt(r.need) + '）' : ''); return; }
      renderMod(el, d, mod);
      $('#finPayMsg').style.color = '#7BC98F';
      $('#finPayMsg').textContent = '✔ 已核发本月薪酬（实发 ' + fmt(r.sum.netPay) + '，企业承担五险一金/年金 ' + fmt(r.sum.corpExtra) + '）。';
    });
    return;
  }
  if (mod.sp === 'tax') {
    if (typeof SIM === 'undefined' || typeof SIM.calcTax !== 'function') { el.innerHTML = '<h4>税务筹划与申报</h4><div class="cpNote">税务账还没算出来，稍后再看。</div>'; return; }
    const tx = SIM.tax, am = tx.accruedMonth, aq = tx.accruedQuarter;
    /* 无累计账目时不再用写死旧数回退：读当月账目（finMonthPL）现算；当月无账目或只有汇总时计 0，不编数。 */
    var _taxPL = null;
    try { if (typeof finMonthPL === 'function') { var _tym = SIM._taxYm(SIM.day); _taxPL = finMonthPL(_tym.y, _tym.ym); } } catch (e) {}
    var _taxRow = function (k) { if (!_taxPL || _taxPL.partial || !_taxPL.rows) return 0; for (var _i = 0; _i < _taxPL.rows.length; _i++) if (_taxPL.rows[_i].key === k) return _taxPL.rows[_i].amtC / 100; return 0; };
    const mBase = am.days > 0 ? am : { rev: _taxPL ? _taxPL.revC / 100 : 0, food: _taxRow('food'), rent: _taxRow('rent'), labor: _taxRow('labor'), util: _taxRow('util'), other: _taxRow('other') };
    const qBase = aq.days > 0 ? aq : { rev: mBase.rev * 3, food: mBase.food * 3, rent: mBase.rent * 3, labor: mBase.labor * 3, util: mBase.util * 3, other: mBase.other * 3 };
    const mRes = SIM.calcTax({ ...mBase, periodType: tx.taxpayerType === 'small' ? 'quarter' : 'month', carryoverCredit: tx.carryoverCredit });
    const qRes = SIM.calcTax({ ...qBase, periodType: 'quarter', carryoverCredit: 0 });
    const curYm = SIM._taxYm(SIM.day);
    const pendingHtml = tx.pendingReturns.length
      ? tx.pendingReturns.map(r => {
          const late = SIM.day > r.dueDay ? (SIM.day - r.dueDay) : 0;
          const lf = late > 0 ? Math.round(r.taxDue * SIM.TAX_RATES.lateFeeRatePerDay * late) : 0;
          return '<tr><td><b>' + r.period + '</b> · ' + r.title + ' <span class="pill ' + (r.status === '逾期' ? 'warn' : 'mid') + '">' + r.freq + ' · ' + r.status + '</span></td><td style="color:var(--mut);font-size:11px">' + r.detail + (lf ? ' · 滞纳金 ' + fmt(lf) : '') + '</td><td class="r" style="color:#FFD98A;font-weight:800">' + fmt(r.taxDue + lf) + '</td><td class="r"><button class="actBtn" data-file-ret="' + r.id + '">申报缴税</button></td></tr>';
        }).join('')
      : '<tr><td colspan="4" style="color:var(--mut)">当前无待申报期次（每月1–15日申报上月增值税，1/4/7/10月1–15日预缴上季所得税）</td></tr>';
    const histHtml = tx.history.length
      ? '<div style="margin-top:8px;font-size:11.5px;color:var(--mut)"><b>最近申报：</b>' + tx.history.slice(0, 3).map(h => h.period + ' ' + h.title + '（' + fmt(h.totalPaid) + '）').join(' · ') + '</div>'
      : '';
    el.innerHTML = '<h4>税务筹划与按期申报 · ' + curYm.y + '年' + curYm.m + '月（' + (tx.taxpayerType === 'general' ? '增值税月报 + 所得税季报' : '增值税季报 + 所得税季报') + '）' + (am.days > 0 || _taxPL ? '' : ' · 本月账目未产生，测算为 0') + '</h4>' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0">' +
      '<select id="finTxType" style="background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit;font-size:12px"><option value="general"' + (tx.taxpayerType === 'general' ? ' selected' : '') + '>一般纳税人（月报 6%）</option><option value="small"' + (tx.taxpayerType === 'small' ? ' selected' : '') + '>小规模纳税人（季报 1%）</option></select>' +
      '<select id="finTxInv" style="background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit;font-size:12px"><option value="0.6"' + (tx.invoiceRatio === 0.6 ? ' selected' : '') + '>专票 60%</option><option value="0.8"' + (tx.invoiceRatio === 0.8 ? ' selected' : '') + '>专票 80%</option><option value="1"' + (tx.invoiceRatio === 1 ? ' selected' : '') + '>专票 100%</option></select>' +
      '<label style="font-size:11.5px;color:var(--mut);font-weight:700;cursor:pointer"><input type="checkbox" id="finTxCit"' + (tx.smallMicroCit ? ' checked' : '') + '> 小微 5%</label>' +
      '<label style="font-size:11.5px;color:var(--mut);font-weight:700;cursor:pointer"><input type="checkbox" id="finTxHalf"' + (tx.surtaxHalf ? ' checked' : '') + '> 附加减半</label>' +
      '<span style="margin-left:auto;font-size:12px;color:#7BC98F;font-weight:800">累计已缴 ' + fmt(tx.paidTotal) + '</span></div>' +
      '<table class="pl"><tr><th>待申报期次</th><th>计税说明</th><th class="r">应缴金额</th><th></th></tr>' + pendingHtml + '</table>' +
      '<div class="kvR" style="margin-top:8px"><span>当期未出账预估（' + (tx.taxpayerType === 'general' ? ('本月已累 ' + am.days + ' 天增值税及附加') : ('本季已累 ' + aq.days + ' 天增值税及附加')) + '）</span><b>' + fmt(mRes.vatDue + mRes.surtaxTotal) + '</b></div>' +
      '<div class="kvR"><span>本季（' + curYm.yq + '）预估企业所得税（已累 ' + aq.days + ' 天）</span><b>' + fmt(qRes.citDue) + '</b></div>' +
      histHtml + '<div id="finTxMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    $('#finTxType').addEventListener('change', e => { tx.taxpayerType = e.target.value; renderMod(el, d, mod); });
    $('#finTxInv').addEventListener('change', e => { tx.invoiceRatio = +e.target.value; renderMod(el, d, mod); });
    $('#finTxCit').addEventListener('change', e => { tx.smallMicroCit = e.target.checked; renderMod(el, d, mod); });
    $('#finTxHalf').addEventListener('change', e => { tx.surtaxHalf = e.target.checked; renderMod(el, d, mod); });
    el.querySelectorAll('[data-file-ret]').forEach(btn => btn.addEventListener('click', () => {
      let r;
      if (typeof tax363Pay === 'function') {
        if (typeof tax363Submit === 'function') tax363Submit(btn.dataset.fileRet);
        r = tax363Pay(btn.dataset.fileRet);
        if (r && !r.ok && r.needFounderConfirm && typeof confirm === 'function' && confirm(r.msg)) {
          r = tax363Pay(btn.dataset.fileRet, { founderConfirmed: true });
        }
        if (r && r.ok) r = { ok: true, paid: r.paidYuan, item: { period: '', title: '税款' } };
        else if (r) r = { ok: false, reason: r.msg || '这笔税款没能缴出去', need: r.cost };
      } else {
        r = SIM.fileReturn(btn.dataset.fileRet);
      }
      if (!r.ok) { $('#finTxMsg').style.color = '#FF9D9D'; $('#finTxMsg').textContent = '⚠ ' + r.reason + '（需 ' + fmt(r.need) + '）'; return; }
      renderMod(el, d, mod);
      $('#finTxMsg').style.color = '#7BC98F';
      $('#finTxMsg').textContent = '✔ 已申报 ' + r.item.period + ' ' + r.item.title + '，实缴 ' + fmt(r.paid) + '。';
      if (typeof refreshTodos === 'function') refreshTodos();
    }));
    return;
  }
  if (mod.sp === 'expops') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（选址评估与工程督办）。全局量 typeof 守卫。
    const sites = (typeof BIZ !== 'undefined' && BIZ.sites) ? BIZ.sites : [];
    const activePlan = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.find(p => p.status === 'active') : null;
    // v2.11：盯梢中的铺位在评分旁加标记、附「付定金锁点」按钮（只读 rivals 域，不改选址流程）。
    let _rvSt = null; try { if (typeof rivalState === 'function') _rvSt = rivalState(); } catch (e) {}
    const _rvDay = (typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : 0;
    const _watchOf = (i) => {
      if (!_rvSt || !_rvSt.siteWatch) return null;
      const w = _rvSt.siteWatch[i];
      return (w && w.state === '盯梢中') ? w : null;
    };
    const _watchBrand = (w) => {
      try { if (typeof rivalBrand === 'function') { const b = rivalBrand(w.brandId); if (b) return b.name; } } catch (e) {}
      return '对手';
    };
    el.innerHTML = '<h4>选址评估与工程督办</h4>' +
      (activePlan ? '<div class="kvR"><span>当前筹建：' + activePlan.city + ' ' + activePlan.count + ' 家（' + (activePlan.stages[activePlan.cur] ? activePlan.stages[activePlan.cur].name : '') + '）</span><button class="actBtn" id="expGoPipe">进入开店管线 →</button></div>' : '<div class="cpNote">当前暂无进行中的新店筹建批次，可在下面选址立项或进入开店管线发起。</div>') +
      '<table class="pl" style="margin-top:8px"><tr><th>候选铺位</th><th>商圈</th><th class="r">月租</th><th class="r">评分</th><th></th></tr>' +
      sites.map((s, i) => {
        const w = _watchOf(i);
        const mark = w ? ' <span class="pill warn" id="expWatch' + i + '">「' + _watchBrand(w) + '已在接触 · 还剩 ' + Math.max(0, w.deadlineDay - _rvDay) + ' 天」</span>' : '';
        const lockBtn = (w && !(w.lockedUntil > 0)) ? ' <button class="actBtn" data-exp-lock="' + i + '">付定金锁点</button>' : '';
        return '<tr><td>' + s[0] + '</td><td>' + s[1] + '</td><td class="r">' + s[3] + '</td><td class="r"><b>' + s[6] + '</b>' + mark + '</td><td class="r" id="expSt' + i + '"><button class="actBtn" data-exp-site="' + i + '">立项签约</button>' + lockBtn + '</td></tr>';
      }).join('') + '</table><div id="expMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    const gp = (typeof $ === 'function') ? $('#expGoPipe') : null;
    if (gp) gp.addEventListener('click', () => { if (typeof closeSheet === 'function') closeSheet(); if (typeof openSheet === 'function') openSheet('develop', '城市发展'); if (typeof renderSection === 'function') renderSection('develop', '开店管线'); });
    el.querySelectorAll('[data-exp-site]').forEach(b => b.addEventListener('click', () => {
      const s = sites[+b.dataset.expSite];
      if (typeof newAppr === 'function') newAppr('门店选址', '拓展建设中心', '刘志强', 116000, '选址立项：' + s[0], s[1] + ' · 面积 ' + s[2] + ' · 月租 ' + s[3]);
      // v2.11：盯梢中的铺位，立项当场保住（对手退出，标记随之消失；审批创建即保住，不等审批执行）
      try { if (typeof rivalKeepSite === 'function') rivalKeepSite(+b.dataset.expSite); } catch (e) {}
      const wEl = (typeof $ === 'function') ? $('#expWatch' + b.dataset.expSite) : null; if (wEl && wEl.remove) wEl.remove();
      const stEl = (typeof $ === 'function') ? $('#expSt' + b.dataset.expSite) : null; if (stEl) stEl.innerHTML = '<span class="pill">已报批</span>';
      const mEl = (typeof $ === 'function') ? $('#expMsg') : null; if (mEl) mEl.textContent = '✔ 已为「' + s[0] + '」提交选址立项审批。';
    }));
    el.querySelectorAll('[data-exp-lock]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.expLock;
      let ok = false;
      try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.lockSite === 'function') ok = GAME.mut.rivals.lockSite(i); } catch (e) { ok = false; }
      if (ok) {
        if (b.remove) b.remove();
        // 倒计时已延长 30 天，刷新行内标记
        let left = null;
        try { const w2 = rivalState().siteWatch[i]; if (w2) left = Math.max(0, w2.deadlineDay - ((typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : 0)); } catch (e) {}
        const wEl = (typeof $ === 'function') ? $('#expWatch' + i) : null;
        if (wEl && left != null) { const bn = (() => { try { const w3 = rivalState().siteWatch[i]; return w3 ? _watchBrand(w3) : '对手'; } catch (e) { return '对手'; } })(); wEl.textContent = '「' + bn + '已在接触 · 还剩 ' + left + ' 天」'; }
        const mEl = (typeof $ === 'function') ? $('#expMsg') : null; if (mEl) mEl.textContent = '✔ 已为「' + sites[i][0] + '」付定金锁点，30 天内不会签给别人。';
      } else {
        if (typeof toastMsg === 'function') toastMsg('可用现金不足，付不了这笔定金。');
      }
    }));
    return;
  }
  if (mod.sp === 'lawreview') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（合同审查与证照合规）。全局量 typeof 守卫。
    const _fmtL = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const issues = stores.filter(s => (s.cert && s.cert !== '齐全') || (s.lease && s.lease.indexOf('2026') >= 0));
    const contracts = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' && (a.type === '合同审批' || a.amount >= 50000)) : [];
    const _lawTotal = (typeof GAME_STORES !== 'undefined' && isFinite(GAME_STORES)) ? GAME_STORES : null;
    const _lawRest = (_lawTotal != null && _lawTotal > stores.length)
      ? '其余 ' + (_lawTotal - stores.length) + ' 家还没逐店建档，这项暂缺，不敢说全都合规。'
      : '其余门店还没逐店建档，这项暂缺。';
    el.innerHTML = '<h4>合同审查与门店证照/租约合规</h4>' +
      (issues.length ? '<table class="pl"><tr><th>门店</th><th>合规风险项</th><th></th></tr>' + issues.map((s, i) => '<tr><td>' + s.name + '</td><td style="color:#FF9D9D">' + (s.cert !== '齐全' ? s.cert : ('租约 ' + s.lease)) + '</td><td class="r"><button class="actBtn" data-law-fix="' + s.id + '">合规处理</button></td></tr>').join('') + '</table><div class="cpNote">上面只查了有档案的 ' + stores.length + ' 家；' + _lawRest + '</div>' : '<div class="cpNote">有档案的 ' + stores.length + ' 家店里，没查出证照或租约到期的问题；' + _lawRest + '</div>') +
      '<div style="margin-top:10px"><b style="font-size:12px;color:#FFD98A">高额/合同待审（' + contracts.length + ' 份）</b>' +
      (contracts.length ? contracts.slice(0, 3).map(c => '<div class="kvR"><span>' + c.no + ' · ' + c.title + '（' + _fmtL(c.amount || 0) + '）</span><button class="actBtn blue" data-law-ok="' + c.id + '">法务审签</button></div>').join('') : '<div class="cpNote" style="margin-top:4px">当前无积压待审合同。</div>') +
      '</div><div id="lawMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div><div id="lawBox" style="margin-top:14px"></div>';
    if (typeof renderLawContracts === 'function') { const _lw = el.querySelector('#lawBox'); if (_lw) renderLawContracts(_lw, (typeof BIZ !== 'undefined' ? BIZ : null), d); }
    el.querySelectorAll('[data-law-fix]').forEach(b => b.addEventListener('click', () => {
      const mEl = (typeof $ === 'function') ? $('#lawMsg') : null; if (mEl) mEl.textContent = '证照续办在下方证照台账里逐张办：先校验、再扣代办费、等办结天数，逾期罚款与停业整顿都记在台账上。';
    }));
    el.querySelectorAll('[data-law-ok]').forEach(b => b.addEventListener('click', () => {
      if (typeof apprAct === 'function') apprAct(+b.dataset.lawOk, 'approve', '法务合规中心审查通过');
      renderMod(el, d, mod);
      const mEl = (typeof $ === 'function') ? $('#lawMsg') : null; if (mEl) mEl.textContent = '✔ 合同法务审查已签署通过。';
    }));
    return;
  }
  if (mod.sp === 'audcheck') {
    // v3.20：专项审计/举报核查/内控评价都在本页上方审计卡里办（audit-ops.js，
    // 真扣钱等天数、问题逐项销项）；下方内控体系建设照旧（钱路体检/拆岗/线索深挖）。
    el.innerHTML = '<h4>专项审计与风控核查</h4><div style="font-size:13px;color:var(--mut);font-weight:700;line-height:1.8">采购、门店经营、库存盘点、工程结算四摊账在本页上方的审计卡里立项：郑丽娟带队翻几天账出问题清单，问题逐项整改销项，拖过两周升级督办；举报箱与内控评价也在审计卡里。</div><div id="ictrlBox" style="margin-top:14px"></div>';
    if (typeof renderInternalControl === 'function') { const _ic = el.querySelector('#ictrlBox'); if (_ic) renderInternalControl(_ic, (typeof BIZ !== 'undefined' ? BIZ : null), d); }
    return;
  }
  if (mod.sp === 'diag') {
    /* v4.29：巡检问题照有档案门店健康度与评分现算，
     * 没账明说暂缺，不再摆写死的四家问题店。 */
    var _stores = (typeof BIZ !== 'undefined' && Array.isArray(BIZ.storesX)) ? BIZ.storesX : [];
    var _bad = _stores.filter(s => s && s.status !== '已关店' &&
      ((typeof s.health === 'number' && s.health < 85) ||
       (typeof s.rating === 'number' && s.rating < 4)));
    el.innerHTML = '<h4>门店巡检 · 照有档案门店的健康度与评分看</h4>' +
      (_bad.length
        ? '<table class="pl"><tr><th>门店</th><th>问题类型</th><th>诊断指标</th><th>优先级</th><th></th></tr>' +
          _bad.map((s, i) => '<tr><td>' + s.name + '</td><td>' +
            (s.health < 80 ? '健康度偏低' : s.rating < 4 ? '评分偏低' : '健康度待提升') +
            '</td><td>健康度 ' + s.health + ' 分 · 评分 ' + s.rating + '</td><td><span class="pill ' +
            (s.health < 80 ? 'warn' : 'mid') + '">' + (s.health < 80 ? '高' : '中') +
            '优先级</span></td><td class="r" id="dgSt' + i + '"><button class="actBtn" data-dg="' +
            i + '">派单整改</button></td></tr>').join('') + '</table>' +
          '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">全国 ' +
          ((typeof GAME !== 'undefined' && GAME.state && GAME.state.stores && GAME.state.stores.total) || _stores.length) +
          ' 家里有档案的 ' + _stores.length + ' 家逐家看了，其余店的巡检结果暂缺。</div>'
        : '<div style="font-size:13px;color:var(--mut);font-weight:700;line-height:1.8">有档案的门店健康度与评分都在线以上，暂无要派单整改的店；其余门店的巡检结果暂缺，不编问题。</div>');
    el.querySelectorAll('[data-dg]').forEach(b => b.addEventListener('click', () => { const s = _bad[+b.dataset.dg]; if (s && typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '门店经营整改：' + s.name, dept: '运营管理中心', owner: s.mgr || '区域经理', due: gDay + 2, pr: 0 }); b.parentElement.innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已派单进督办 · 48h 内复查</span>'; }));
    return;
  }
  if (mod.sp === 'fraud') {
    /* v4.29：采购舞弊线索没有逐笔真账支撑时明说暂缺，
     * 不摆写死的异常单立案；真核查在审计卡里立项翻账。 */
    el.innerHTML = '<h4>采购舞弊监控 · 价格 / 重复采购 / 关联交易</h4>' +
      '<div style="font-size:13px;color:var(--mut);font-weight:700;line-height:1.8">眼下没有逐笔核对出的价格异常、重复采购或关联交易线索，这项暂缺，不凭空立案。采购专项审计在审计风控中心那张卡里立项：翻采购流水与供应商报价，对上了再立案深挖。</div>';
    return;
  }
  if (mod.sp === 'abtest') {
    if (typeof ABTEST_READY !== 'undefined' && ABTEST_READY && typeof abRenderCenter === 'function') {
      abRenderCenter(el, function () { renderMod(el, d, mod); });
    } else {
      el.innerHTML = '<h4>两种优惠，试试哪种更赚钱</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">店里正忙着，稍后再来定这件事。</div>';
    }
    return;
  }
  if (mod.sp === 'forecast') {
    el.innerHTML = '<h4>人力资源预测系统</h4><div style="display:flex;gap:10px;align-items:center;font-size:13px;font-weight:700;color:var(--mut)">计划新开门店 <input id="fcN" type="number" value="20" min="1" max="200" style="width:76px;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#fff;padding:6px 8px;font:inherit"> 家</div><div id="fcOut" style="margin-top:10px"></div>';
    var _reserveMgr = 0;
    try {
      var _emps = (typeof GAME !== 'undefined' && GAME.state && GAME.state.employees &&
        Array.isArray(GAME.state.employees.list)) ? GAME.state.employees.list : [];
      _reserveMgr = _emps.filter(p => p && /储备/.test(String(p.role || p.title || '')) &&
        p.status !== '离职' && p.status !== '已离职').length;
    } catch (e) {}
    const calc = () => { const n = Math.max(1, +$('#fcN').value || 0); const rows = [['店长', n, '1 人/店'], ['区域经理', Math.ceil(n / 8), '1 人 / 8 店'], ['厨师长', n, '1 人/店'], ['厨师', n * 3, '3 人/店'], ['服务员', n * 7, '7 人/店'], ['收银', n, '1 人/店'], ['储备培训周期', '约 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月', '分批入职']]; $('#fcOut').innerHTML = rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><span>' + r[2] + '</span><b>' + (typeof r[1] === 'number' ? r[1] + ' 人' : r[1]) + '</b></div>').join('') + '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:8px">当前储备：店长 ' + _reserveMgr + ' 人（缺口 ' + Math.max(0, n - _reserveMgr) + '）· 建议提前 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月启动招聘与培训。</div>'; };
    $('#fcN').addEventListener('input', calc); calc();
    return;
  }
  if (mod.sp === 'monitor') {
    el.innerHTML = '<h4>门店系统运维</h4><div style="font-size:13px;color:var(--mut);font-weight:700;line-height:1.8">巡检、隐患整改、备份恢复演练、离职账号回收都在本页上方的运维卡里办：逐店看收银机、打印机和店里网络，查出隐患花钱整改销项，拖过两周不修收银结账天天卡顿。</div>';
    return;
  }
  if (mod.sp === 'veto') {
    /* v4.29：独立否决权只照真账行使——有档案门店健康度
     * 跌破 70 红线才摆停业整顿，没有就明说暂无重大隐患，
     * 不凭写死前提真停一家店。 */
    var _vs = (typeof BIZ !== 'undefined' && Array.isArray(BIZ.storesX)) ? BIZ.storesX : [];
    var _hazard = _vs.filter(s => s && s.status === '营业中' &&
      typeof s.health === 'number' && s.health < 70)
      .sort((a, b) => a.health - b.health)[0] || null;
    el.innerHTML = '<h4>独立否决权 · 重大食品安全隐患</h4>' +
      (_hazard
        ? '<div class="revCard" style="margin:8px 0;border-color:rgba(255,107,107,.5)"><div class="rh"><span>' +
          _hazard.name + ' · 健康度 ' + _hazard.health + ' 分（红线 70）</span><span class="pill warn">重大隐患</span></div>' +
          '<div class="rc">这家店的健康度已跌破红线，质量安全中心可不经运营审批，直接触发停业整顿。</div>' +
          '<div style="margin-top:9px" id="vtZone"><button class="actBtn red" id="vtBtn">触发停业整顿</button></div></div>'
        : '<div style="font-size:13px;color:var(--mut);font-weight:700;line-height:1.8">有档案的门店健康度都在 70 红线以上，眼下没有要行使否决权的重大隐患；其余门店的巡检结果暂缺，不凭空停业。</div>') +
      '<div id="qaBox" style="margin-top:14px"></div>';
    if (typeof renderFoodSafety === 'function') { const _qa = el.querySelector('#qaBox'); if (_qa) renderFoodSafety(_qa, (typeof BIZ !== 'undefined' ? BIZ : null), d); }
    var _vtBtn = el.querySelector('#vtBtn');
    if (_vtBtn && _hazard) _vtBtn.addEventListener('click', () => { _hazard.status = '停业整顿'; if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: _hazard.name + '食品安全停业整改', dept: '质量安全中心', owner: '孙丽', due: gDay + 2, pr: 0 }); if (window.CITYREAL && CITYREAL.refreshPins) CITYREAL.refreshPins(); $('#vtZone').innerHTML = '<span style="color:#FF9D9D;font-weight:900;font-size:13px">⛔ 已停业整顿 · 门店已停止接单并下发整改任务</span>'; });
    return;
  }
  if (mod.sp === 'sim') {
    el.innerHTML = '<h4>往后几年怎么走 · 拨一拨看看 1 / 3 / 5 年</h4>' +
      [['年新开门店', 'simOpen', 24, 4, 60, ' 家'], ['租金年涨幅', 'simRent', 4, 0, 10, '%'], ['人工年涨幅', 'simLabor', 6, 0, 12, '%'], ['原料年涨幅', 'simMat', 3, -5, 15, '%']].map(r => '<div style="display:flex;gap:12px;align-items:center;margin-top:10px;font-size:12.5px;font-weight:700;color:var(--mut)"><span style="width:96px">' + r[0] + '</span><input type="range" id="' + r[1] + '" min="' + r[3] + '" max="' + r[4] + '" value="' + r[2] + '" style="flex:1;accent-color:#E8890C"><b style="color:#fff;width:56px;text-align:right" id="' + r[1] + 'V">' + r[2] + r[5] + '</b></div>').join('') +
      '<div id="simOut" style="margin-top:14px"></div><div id="stratBox" style="margin-top:14px"></div>';
    if (typeof renderStrategyPlan === 'function') { const _st = el.querySelector('#stratBox'); if (_st) renderStrategyPlan(_st, (typeof BIZ !== 'undefined' ? BIZ : null), d); }
    const calc = () => {
      const o = +$('#simOpen').value, rent = +$('#simRent').value / 100, lab = +$('#simLabor').value / 100, mat = +$('#simMat').value / 100;
      ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach((id, i) => { $('#' + id + 'V').textContent = $('#' + id).value + [' 家', '%', '%', '%'][i]; });
      var _baseStores = 68, _revWanM = _hqMonthlyRevWan();
      try { if (GAME.state.stores.total > 0) _baseStores = GAME.state.stores.total; } catch (e) {}
      var _annualRevWan = _revWanM != null ? _revWanM * 12 : 286.4 * 12;
      var _netRate = 13.2 / 286.4;
      try {
        var _plNow = (typeof finMonthPL === 'function' && typeof gameDate === 'function')
          ? finMonthPL(gameDate(gDay).getFullYear(), gameDate(gDay).getFullYear() + '-' + String(gameDate(gDay).getMonth() + 1).padStart(2, '0')) : null;
        if (_plNow && _plNow.revC > 0 && _plNow.netC != null) _netRate = _plNow.netC / _plNow.revC;
      } catch (e) {}
      const yrs = [1, 3, 5].map(y => { const stores = _baseStores + o * y; const revPer = _annualRevWan / _baseStores * Math.pow(1 - rent * .35 - lab * .3 - mat * .3, y); const profit = stores * revPer * _netRate * Math.pow(1 - (rent + lab + mat) * .12, y); return [y, stores, Math.round(profit)]; });
      $('#simOut').innerHTML = yrs.map(r => '<div class="kvR"><span>' + r[0] + ' 年后 · 门店 ' + r[1] + ' 家</span><span style="flex:1;margin:0 14px"><span class="bar2" style="display:block"><i style="width:' + Math.min(100, r[2] / 30) + '%"></i></span></span><b>年利润 ¥' + r[2].toLocaleString() + ' 万</b></div>').join('') + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">按当前趋势推算的结果，仅供参考。</div>';
    };
    ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach(id => $('#' + id).addEventListener('input', calc)); calc();
    return;
  }
  if (mod.sp === 'tickets') {
    el.innerHTML = '<h4>客诉工单队列</h4><div style="font-size:13px;color:var(--mut);font-weight:700;line-height:1.8">待处理的投诉、等电话回访确认的单子、金卡黑金待回访名单和服务质量抽检都在本页上方的客服卡里办：标准处理、回访挽回、加急赔付三档由你定，拖过约好日子没人管的单子排在最前面。</div>';
    return;
  }
  el.innerHTML = '<h4>' + mod.t + '</h4>';
}
