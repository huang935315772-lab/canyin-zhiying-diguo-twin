/* ================= 总部管理 · 企业级组织运营系统 ================= */
const DEPTS = [
  { id: 'ceo', icon: '👑', name: 'CEO 办公室', lead: '林静姝 · 董事会秘书', hc: 8, budget: 42, used: 46, eff: 96,
    kpis: [['待批事项', '6 件'], ['年度战略目标', '达成 78%'], ['董事会决议', '12 项'], ['重点督办', '4 项']],
    mods: [{ t: 'CEO 经营总览', sp: 'ceohub' }, { t: '战略目标追踪', rows: [['全国门店 100 家', '68 家 · 68%', 'mid'], ['年营收 ¥3 亿', '¥1.93 亿 · 64%', 'mid'], ['新一线城市全覆盖', '11 / 15 城', ''], ['数字化覆盖率', '92%', '']] }, { t: '决议与督办', rows: [['新总部大楼购置', '法务审核中', 'mid'], ['华东大区组织调整', '已通过 · 执行中', ''], ['年度预算 V2 修订', '待董事会表决', 'mid']] }],
    appr: [['华东大区 Q3 预算追加 ¥120 万', '财务管理中心'], ['新总部大楼购置合同终稿', '法务合规中心']],
    proj: [['集团五年战略规划', 62], ['组织架构升级（13 中心）', 85]] },
  { id: 'ops', icon: '🎯', name: '运营管理中心', lead: '王建国 · 运营总监', hc: 46, budget: 182, used: 64, eff: 92,
    kpis: [['直营门店', '68 家'], ['门店平均健康度', '88.6 分'], ['本月巡店完成', '61 / 68 家'], ['异常门店', '3 家']],
    mods: [{ t: '门店巡检', sp: 'diag' }, { t: '区域运营', rows: [['华南大区（广州/深圳）', '32 家 · 健康度 90.1', ''], ['华东大区（上海/杭州）', '21 家 · 健康度 87.4', ''], ['华北大区（北京）', '15 家 · 健康度 86.9', ''], ['区域经理绩效（月）', '华南 A · 华东 B+ · 华北 B', '']] }, { t: '营业标准与评级', rows: [['门店评级 S 级', '9 家', ''], ['门店评级 A 级', '31 家', ''], ['门店评级 C 级（整改中）', '3 家', 'warn'], ['出餐标准时长', '≤ 12 分钟 · 达标率 94%', '']] }, { t: '菜品研发', sp: 'dishes' }],
    appr: [['行无疆·北京1店关停调整方案', '区域运营'], ['行无疆·天河城店营业时间延长申请', '门店']],
    proj: [['门店标准化手册 V3', 74], ['店长轮训计划', 48]] },
  { id: 'scm', icon: '🚚', name: '供应链中心', lead: '赵天宇 · 供应链总监', hc: 28, budget: 264, used: 71, eff: 88,
    kpis: [['合作供应商', '26 家'], ['采购成本指数', '101.2'], ['冷链准时率', '98.2%'], ['库存周转', '9.6 天']],
    mods: [{ t: '中央厨房', sp: 'kitchen' }, { t: '采购舞弊监控', sp: 'fraud' }, { t: '供应商管理', rows: [['主力供应商', '9 家 · 准时率 98%+', ''], ['本月准入审核', '3 家待审', 'mid'], ['评级淘汰预警', '1 家（大旺冻品）', 'warn'], ['平均账期', '38 天', '']] }, { t: '仓储与冷链', rows: [['中央仓库存健康', '青菜告急 · 已自动补货', 'mid'], ['冷链在途', '7 车 · 温度异常 0', ''], ['配送路线优化', '本周节省 412 公里', '']] }],
    appr: [['PO-2026-0841 肉类采购 ¥28,600', '采购部'], ['新供应商「粤西禽业」准入', '品控部']],
    proj: [['华东区域仓选址', 35], ['批次追溯系统上线', 67]] },
  { id: 'mkt', icon: '📣', name: '品牌营销中心', lead: '孙悦 · 品牌总监', hc: 22, budget: 220, used: 83, eff: 90,
    kpis: [['会员总数', '124,380'], ['本月营销 ROI', '3.8×'], ['品牌舆情', '正面 87%'], ['活动进行中', '6 个']],
    mods: [{ t: '营销实验（A/B）', sp: 'abtest' }, { t: '品牌与舆情', rows: [['品牌视觉规范 V4', '执行率 96%', ''], ['社交媒体粉丝', '抖音 42 万 · 小红书 18 万', ''], ['舆情预警', '1 条待处理（差评发酵）', 'warn'], ['竞品情报', '粤陈记新开旗舰店', 'mid']] }, { t: '会员运营', sp: 'member', rows: [['复购率（30 天）', '41%', ''], ['储值余额', '¥386 万', ''], ['流失预警会员', '2,140 人', 'mid']] }],
    appr: [['国庆全国活动预算 ¥86,000', '市场部'], ['新品上市推广方案', '产品部']],
    proj: [['品牌升级 V4 视觉', 58], ['会员分层运营体系', 71]] },
  { id: 'fin', icon: '💰', name: '财务管理中心', lead: '郑会计 · 财务总监', hc: 14, budget: 86, used: 48, eff: 95,
    kpis: [['现金余额', '¥265,700'], ['本月净利润率', '9.8%'], ['应付账款', '¥412 万'], ['贷款余额', '¥180 万']],
    mods: [{ t: '三级财务核算', rows: [['总部汇总', '费用率 11.2% · 预算内', ''], ['华南大区', '利润率 11.4%', ''], ['华东大区', '利润率 9.6%', ''], ['门店逐店', '单店盈亏全覆盖 · 可追溯至交易', '']] }, { t: '三大报表与资金', rows: [['利润表（本月）', '实时值见「月度 / 年度经营总表」', ''], ['资产负债表', '—', ''], ['现金流量表', '实时值见「月度 / 年度经营总表」', ''], ['银行贷款', '经营贷 ¥180 万 · 利率 3.85%', 'mid']] }, { t: '月度 / 年度经营总表', sp: 'finreport' }, { t: '税务筹划与申报', sp: 'tax' }, { t: '薪酬与五险一金核发', sp: 'payroll' }, { t: '银行与融资', sp: 'bankfin' }, { t: '企业信用', sp: 'credit' }, { t: '企业估值', sp: 'valuation' }],
    appr: [['市场部 Q3 投放报销 ¥42,300', '品牌营销中心'], ['拓展部装修款拨付 ¥210,000', '拓展建设中心']],
    proj: [['三级核算系统升级', 44], ['全面预算管理落地', 59]] },
  { id: 'hr', icon: '👥', name: '人力资源中心', lead: '林小梅 · HR 总监', hc: 11, budget: 64, used: 52, eff: 89,
    kpis: [['全公司员工', '515 人'], ['月度流失率', '2.1%'], ['编制满足率', '94%'], ['储备店长', '9 人']],
    mods: [{ t: '人力资源预测系统', sp: 'forecast' }, { t: '五险一金与企业年金', sp: 'benefits' }, { t: '招聘与编制', rows: [['本月招聘需求', '23 人 · 已到岗 15', 'mid'], ['关键岗位缺口', '区域经理 1 · 厨师长 2', 'warn'], ['劳动合同到期', '本月 7 份待续签', 'mid']] }, { t: '绩效与梯队', rows: [['绩效优秀率', '31%', ''], ['店长继任梯队', '9 人储备 · 覆盖率 82%', ''], ['培训完成率', '91%', '']] }],
    appr: [['华东大区区域经理任命', '运营管理中心'], ['秋季校招计划（30 人）', '招聘部']],
    proj: [['人才梯队与继任计划', 53], ['岗位技能认证体系', 66]] },
  { id: 'it', icon: '💻', name: '信息技术中心', lead: '陈工 · 技术总监', hc: 9, budget: 118, used: 66, eff: 87,
    kpis: [['系统可用性', '99.95%'], ['门店在线率', '100%'], ['待处理工单', '7 单'], ['安全事件', '本月 0 起']],
    mods: [{ t: '7×24 运行监控', sp: 'monitor' }, { t: '系统与资产', rows: [['核心业务系统', '收银/供应链/会员 · 运行中', ''], ['服务器与云资源', '23 台 · 利用率 61%', ''], ['数据备份', '今日已完成 · 异地双份', ''], ['软件版本', '门店端 v1.2.1', 'mid']] }],
    appr: [['门店收银系统 v24 推送', '产品部'], ['新服务器采购 ¥36,000', '运维部']],
    proj: [['数据中台建设', 41], ['灾备演练（季度）', 80]] },
  { id: 'exp', icon: '🏗', name: '拓展建设中心', lead: '刘志强 · 拓展总监', hc: 12, budget: 310, used: 58, eff: 90,
    kpis: [['在建门店', '4 家'], ['候选铺位库', '86 个'], ['本年已开业', '11 家'], ['平均回本周期', '14.2 个月']],
    mods: [{ t: '选址评估与工程督办', sp: 'expops' }, { t: '选址与商圈', rows: [['行无疆·科学城·万达广场店', '评分 91 · 已立项', ''], ['行无疆·番禺·大学城北亭店', '评分 86 · 待立项会', 'mid'], ['候选地址库', '86 个 · 本周新增 5', ''], ['租赁合同到期', '2 家门店 2026 年到期', 'warn']] }, { t: '工程建设', rows: [['行无疆·杭州湖滨店装修', '82% · 预计 6 天完工', ''], ['行无疆·成都太古里店', '图纸审核中', 'mid'], ['工程质量验收', '本月 2 家通过', ''], ['装修费用审核', '平均节约 6.3%', '']] }],
    appr: [['行无疆·科学城店租赁合同签署', '法务合规中心'], ['行无疆·杭州店装修尾款 ¥96,000', '工程部']],
    proj: [['2027 拓展规划（+40 店）', 47], ['门店翻新标准 V2', 63]] },
  { id: 'qa', icon: '🛡', name: '质量安全中心', lead: '周敏 · 品控总监', hc: 10, budget: 58, used: 55, eff: 93,
    kpis: [['门店质量均分', '91.2 分'], ['本月巡检', '64 / 68 家'], ['食品安全事件', '0 起'], ['整改关闭率', '96%']],
    mods: [{ t: '独立否决权 · 重大隐患处置', sp: 'veto' }, { t: '加盟店巡店', sp: 'franchiseInspect' }, { t: '质量巡检与追溯', rows: [['食品留样合规率', '99.2%', ''], ['冷藏温度监控', '68 店在线 · 异常 1 次已处理', ''], ['批次追溯覆盖', '100%（供应商→门店）', ''], ['员工健康证', '3 人待续期', 'warn']] }, { t: '投诉与抽检', rows: [['食品投诉（本月）', '5 起 · 已闭环 4', 'mid'], ['产品质量抽检', '合格率 98.6%', '']] }],
    appr: [['行无疆·北京1店整改复查结论', '巡检组'], ['新供应商准入品控意见', '供应链中心']],
    proj: [['食安追溯二期', 72], ['明厨亮灶全覆盖', 55]] },
  { id: 'law', icon: '⚖️', name: '法务合规中心', lead: '吴律师 · 法务总监', hc: 6, budget: 48, used: 43, eff: 94,
    kpis: [['合同在管', '312 份'], ['证照有效', '全部有效'], ['诉讼仲裁', '2 起进行中'], ['到期提醒', '5 份 / 30 天']],
    mods: [{ t: '合同审查与证照合规', sp: 'lawreview' }, { t: '特许合同与备案', sp: 'franchiseLegal' }, { t: '合同与证照', rows: [['食品经营许可证', '68 店全部有效', ''], ['租赁合同到期（30 天内）', '行无疆·天河城店等 2 份', 'warn'], ['商标续展', '「行无疆」商标 2027 年到期', 'mid'], ['供应商合同审核', '本月 9 份', '']] }, { t: '法律事务', rows: [['劳动争议', '1 起调解中', 'mid'], ['诉讼仲裁', '租赁纠纷 1 · 商标异议 1', 'mid'], ['监管政策跟踪', '新《食品安全法》细则解读中', '']] }],
    appr: [['行无疆·科学城店租赁合同终稿', '拓展建设中心'], ['外包保洁服务协议', '行政部']],
    proj: [['合同电子化归档', 69], ['合规培训全员覆盖', 51]] },
  { id: 'aud', icon: '🔍', name: '审计风控中心', lead: '郑丽娟 · 审计总监（独立汇报董事会）', hc: 7, budget: 52, used: 39, eff: 95,
    kpis: [['在审项目', '5 个'], ['审计问题整改率', '89%'], ['资金异常监控', '实时'], ['举报渠道', '畅通 · 本月 2 件']],
    mods: [{ t: '专项审计与风控核查', sp: 'audcheck' }, { t: '专项审计', rows: [['采购专项审计', '进行中 · 抽查 26 家供应商', 'mid'], ['门店经营审计', '华南区已完成 · 问题 7 项', ''], ['库存盘点审计', '差异率 0.8%', ''], ['工程项目审计', '行无疆·杭州店结算审计待启动', 'mid']] }, { t: '风险监控', rows: [['资金异常', '1 笔大额夜间转账待核实', 'warn'], ['供应商关联风险', '1 家疑似关联交易', 'warn'], ['权限使用审计', '超权限操作 0 次', ''], ['舞弊举报处理', '2 件 · 已立案 1', 'mid']] }],
    appr: [['采购审计报告发布', '审计部'], ['门店审计问题整改延期申请', '运营管理中心']],
    proj: [['内控评价体系', 57], ['风控数据看板', 45]] },
  { id: 'str', icon: '📊', name: '战略数据中心', lead: '数据总监 · 沈亦舟', hc: 12, budget: 96, used: 61, eff: 91,
    kpis: [['年度目标达成', '78%'], ['市场份额（广州）', '6.8%'], ['数据仓库', '覆盖 14 域'], ['决策报告', '本月 9 份']],
    mods: [{ t: '经营情景模拟', sp: 'sim' }, { t: '并购与转让市场', sp: 'acquire' }, { t: '加盟事业', sp: 'franchise' }, { t: '集团的品牌', sp: 'brands' }, { t: '市场与预测', rows: [['全国餐饮市场', '规模 +5.4% · 快餐品类 +7.1%', ''], ['扩张预测', '按当前速度 2027 年达 96 家', ''], ['企业估值', '¥4.2 亿 · +18%', ''], ['竞品份额变化', '粤陈记 +0.4pt 需关注', 'mid']] }],
    appr: [['Q4 经营决策报告发布', '数据部'], ['新城市进入评估（武汉）', '战略部']],
    proj: [['经营数据仓库二期', 64], ['管理驾驶舱升级', 77]] },
  { id: 'cs', icon: '🎧', name: '客户服务中心', lead: '客服总监 · 何晓彤', hc: 18, budget: 72, used: 57, eff: 88,
    kpis: [['客户满意度', '94.6%'], ['今日工单', '126 单'], ['重大客诉', '1 起处理中'], ['平均响应', '3.2 分钟']],
    mods: [{ t: '客诉工单队列', sp: 'tickets' }, { t: '服务质量', rows: [['门店服务评分', '4.5 / 5 · 行无疆·天河城店最高', ''], ['客户流失预警', '高价值会员 86 人待回访', 'mid'], ['退款赔偿（本月）', '¥8,420 · 审批合规', ''], ['服务知识库', '428 条 · 本周更新 12', '']] }],
    appr: [['重大客诉赔偿 ¥2,000', '客服部'], ['会员回访外包方案', '运营部']],
    proj: [['智能客服系统', 38], ['满意度调研体系', 70]] },
  { id: 'dlv', icon: '🚚', name: '配送管理中心', lead: '周建军 · 配送总监', hc: 16, budget: 96, used: 58, eff: 89,
    kpis: [['今日配送', '—'], ['准时率', '—'], ['在途订单', '—'], ['复购率', '—']],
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
  const totHc = DEPTS.reduce((n, d) => n + d.hc, 0), totBud = DEPTS.reduce((n, d) => n + d.budget, 0);
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>行无疆总部 · Lv.4</h4><div style="display:flex;gap:26px;font-size:12.5px;color:var(--mut);font-weight:700;flex-wrap:wrap"><span>办公评分 <b style="color:#fff">86 分</b></span><span>效率加成 <b style="color:#7BC98F">+14%</b></span><span>总部员工 <b style="color:#fff">' + totHc + ' 人</b></span><span>部门月预算 <b style="color:#fff">¥' + totBud + ' 万</b></span><span>待审批汇总 <b style="color:#F5C86B">' + apprCount() + ' 件</b></span><span style="margin-left:auto">距 Lv.5 还差 1,240 经验</span></div><div class="progWrap"><i style="width:72%"></i></div></div>' +
    '<div id="deptTbl"><div style="padding:18px 12px;color:var(--mut);font-size:12.5px;font-weight:700">正在打开部门名单…</div></div>';
  mountTable('#deptTbl', {
    listName: '部门名单', data: DEPTS, layout: 'fitColumns', height: 428,
    columns: [
      { title: '部门', field: 'name', widthGrow: 1.5, formatter: c => '<span style="color:var(--gold2);vertical-align:-3px;margin-right:6px">' + ic(DICON[c.getRow().getData().id] || 'building', 15) + '</span><b style="color:#EAF2FB">' + c.getValue() + '</b>' },
      { title: '负责人', formatter: c => leadName(c.getRow().getData()), width: 86 },
      { title: '编制', field: 'hc', hozAlign: 'center', width: 62, formatter: c => c.getValue() + ' 人' },
      { title: '月预算', field: 'budget', hozAlign: 'right', width: 88, formatter: c => '¥' + c.getValue() + ' 万' },
      { title: '预算消耗', field: 'used', hozAlign: 'center', widthGrow: 1, formatter: c => '<span style="display:inline-block;width:74px;height:6px;border-radius:3px;background:rgba(255,255,255,.12);vertical-align:middle;overflow:hidden"><i style="display:block;height:100%;width:' + c.getValue() + '%;background:' + (c.getValue() > 75 ? '#FF9D5C' : '#53B7F5') + '"></i></span> ' + c.getValue() + '%' },
      { title: '效率', field: 'eff', hozAlign: 'center', width: 64, formatter: c => { const v = (typeof deptEffLive === 'function') ? deptEffLive(c.getRow().getData()) : c.getValue(); return '<b style="color:' + (v >= 92 ? '#7BC98F' : '#EAF2FB') + '">' + v + '</b>'; } },
      { title: '待审批', field: 'appr', hozAlign: 'center', width: 74, formatter: c => { const d = c.getRow().getData(); const n = (typeof APPR !== 'undefined' && APPR) ? APPR.filter(a => a.dept === d.name && a.status === '待审批').length : 0; return n ? '<b style="color:#F5C86B">' + n + ' 件</b>' : '<span style="color:var(--mut)">—</span>'; } },
      { title: '状态', width: 76, hozAlign: 'center', formatter: c => { const d = c.getRow().getData(); const warn = d.used > 75 || ((typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff) < 80; return '<span class="pill' + (warn ? ' mid' : '') + '">' + (warn ? '关注' : '正常') + '</span>'; } },
      { title: '操作', width: 92, hozAlign: 'center', formatter: () => '<button class="actBtn">工作台 →</button>' },
    ],
  }, null, function (el, seq) { _deptTblFailed = true; });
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
  B.innerHTML = '<div class="miniCard glass"><h4>组织架构 · ' + DEPTS.length + ' 大中心</h4><div class="orgTree">' +
    '<div class="orgNode gold">创始人 · 陈默<small>持股 68% · 董事长</small></div><div class="orgLink"></div>' +
    '<div class="orgNode">CEO 办公室<small>战略 / 督办 / 董事会 · ' + ((deptById('ceo') || {}).hc || 8) + ' 人</small></div><div class="orgLink"></div>' +
    '<div class="orgRow">' + rest.slice(0, half).map(node).join('') + '</div><div style="height:8px"></div>' +
    '<div class="orgRow">' + rest.slice(half).map(node).join('') + '</div><div class="orgLink"></div>' +
    '<div class="orgRow">' + [['华南大区', '广州 8 店 · 深圳 3 店'], ['华东大区', '上海 6 店 · 杭州筹备'], ['华北大区', '北京 5 店']].map(d => '<div class="orgNode" style="font-size:12.3px;padding:7px 13px;background:rgba(123,201,143,.13);border-color:rgba(123,201,143,.45)">' + d[0] + '<small style="color:#7BC98F">' + d[1] + '</small></div>').join('') + '</div></div>' +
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
  const kpis = (d.id === 'fin' && typeof finKpiOverrides === 'function') ? finKpiOverrides(d) : d.kpis;
  if (d.id === 'mkt') { try { /* 会员总数与储值余额读 member 台账现算（MEMBER-SPLICE 第 6 条，与 twin.html 本体同款） */
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.memberTotal === 'function') d.kpis.forEach(function (k) { if (k[0] === '会员总数') k[1] = GAME.sel.memberTotal().toLocaleString('zh-CN'); });
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storedLiability === 'function') (d.mods || []).forEach(function (m) { (m.rows || []).forEach(function (r) { if (r[0] === '储值余额') r[1] = '¥' + Math.round(GAME.sel.storedLiability()).toLocaleString('zh-CN'); }); });
  } catch (e) {} }
  B.innerHTML = '<button class="actBtn blue" id="bkHub" style="margin-bottom:10px">← 返回总部总览</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="font-size:16.5px;font-weight:900;color:#FFF3D6">' + d.icon + ' ' + d.name + '</div><div style="font-size:12px;color:var(--mut);font-weight:700">负责人 ' + d.lead + ' · 编制 ' + d.hc + ' 人 · 部门效率 ' + d.eff + '</div><div style="margin-left:auto;font-size:12px;color:var(--mut);font-weight:700">月预算 ¥' + d.budget + ' 万 · 已消耗 ' + d.used + '%</div></div><div class="bar2" style="margin-top:8px"><i style="width:' + d.used + '%"></i></div></div>' +
    '<div class="kpiRow">' + kpis.map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v" style="font-size:19px">' + x[1] + '</div></div>').join('') + '</div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px">' + d.mods.map((m, i) => '<button class="actBtn' + (i === modIx ? '' : ' blue') + '" data-mod="' + i + '">' + m.t + '</button>').join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.9fr 1fr;align-items:start"><div class="miniCard glass" id="modBody"></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>📥 本部门待审批（' + d.appr.length + '）</h4><div id="dAppr">' + (d.appr.length ? d.appr.map((a, i) => '<div class="kvR" id="daRow' + i + '"><span>' + a[0] + '<br><small style="color:var(--mut)">来自 ' + a[1] + '</small></span><button class="actBtn" data-dap="' + i + '">批准</button></div>').join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">暂无待审批</div>') + '</div></div>' +
    '<div class="miniCard glass"><h4>🚧 本部门项目</h4>' + d.proj.map(p => '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:8px">' + p[0] + ' · ' + p[1] + '%</div><div class="bar2 blue"><i style="width:' + p[1] + '%"></i></div>').join('') + '</div></div></div>';
  $('#bkHub').addEventListener('click', () => { curDept = null; renderSection('hq', '总部总览'); });
  B.querySelectorAll('[data-mod]').forEach(b => b.addEventListener('click', () => deptWorkbench(B, d, +b.dataset.mod)));
  B.querySelectorAll('[data-dap]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dap; d.appr.splice(i, 1); deptWorkbench(B, d, modIx); }));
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
      try { if (typeof GAME_LOAN !== 'undefined') r[1] = '贷款余额 ' + _f(GAME_LOAN) + ' · 经营贷利率 3.85%'; } catch (e) {}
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
    /* 会员运营行的复购率读实时值（RUN-7：锚点 41% 只是起点，跑起来后以
     * 配送 stats 的实时复购率为准；配送系统不在场时才留 41% 初值）。 */
    if (mod.t === '会员运营') {
      mod.rows.forEach(function (r) {
        if (r[0] === '复购率（30 天）') {
          try {
            var _rep = (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.delivRepurchase === 'function') ? GAME.sel.delivRepurchase() : null;
            if (typeof _rep === 'number') r[1] = _rep + '%';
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
    const annRevYi = +((dayRevSum * scale * 365) / 100000000).toFixed(2);
    const lastSet = (typeof SIM !== 'undefined' && SIM.lastSettle) ? SIM.lastSettle : null;
    const liveToday = (typeof SIM !== 'undefined' && SIM.today) ? (SIM.today.rev || 0) : 0;
    const dailyInt = Math.round(_loanNow() * 0.0385 / 365);
    const paySum = (typeof SIM !== 'undefined' && SIM.calcPayrollSummary) ? SIM.calcPayrollSummary() : null;
    const monthlyFixed = (paySum ? paySum.totalCost * 0.35 : 687000) + stores.reduce((n, s) => n + ((s.area || 180) * 120), 0) * scale;
    const safeDays = monthlyFixed > 0 ? Math.max(0, Math.round(_cashNow() / (monthlyFixed / 30))) : 99;

    // 2) Strategic OKRs & Plans
    const activePlans = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.filter(p => p.status === 'active') : [];
    const okrs = [
      ['全国门店规模目标', totalStores + ' / 100 家', Math.min(100, Math.round(totalStores))],
      ['年度营收目标（¥3.0 亿）', '年化 ¥' + annRevYi + ' 亿', Math.min(100, Math.round(annRevYi / 3 * 100))],
      ['门店平均健康度（目标 90）', avgHealth + ' 分 · 均分 ' + avgRating, Math.min(100, Math.round(+avgHealth))],
    ];

    // 3) CEO Sign-off Queue (APPR)
    const pendAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' || a.status === '已批准').sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, 5) : [];

    // 4) 14-Center Efficiency Leaderboard
    const deptRows = DEPTS.map(dp => {
      const eff = typeof deptEffLive === 'function' ? deptEffLive(dp) : dp.eff;
      const onJob = (typeof EMP !== 'undefined' && EMP) ? EMP.filter(e => e.dept === dp.id && e.status === '在职').length : dp.hc;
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
        [['可用现金 / 安全天数', _fmtC(_cashNow()), '可支撑约 ' + safeDays + ' 天'], ['银行贷款（3.85%）', _fmtC(_loanNow()), '日息约 ' + _fmtC(dailyInt)], ['今日实时 / 昨日营收', _fmtC(liveToday), lastSet ? ('昨日全店 ' + _fmtC(lastSet.rev) + ' · 净利 ' + _fmtC(lastSet.profit)) : ('8 店日均 ' + _fmtC(dayRevSum))], ['门店网络健康', totalStores + ' 家', '营业 ' + openCnt + ' / 异常停业 ' + stoppedCnt]].map(k => '<div class="kpiS glass" style="padding:7px 10px"><div class="l">' + k[0] + '</div><div class="v" style="font-size:15.5px">' + k[1] + '</div><div class="d">' + k[2] + '</div></div>').join('') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">年度战略目标与扩张管线</b>' +
          okrs.map(o => '<div style="margin-top:6px"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:700"><span>' + o[0] + '</span><b style="color:#EAF2FB">' + o[1] + '</b></div><div class="bar2" style="margin-top:3px"><i style="width:' + o[2] + '%"></i></div></div>').join('') +
          '<div class="kvR" style="margin-top:6px"><span>进行中扩张批次</span><b>' + (activePlans.length ? activePlans.length + ' 批筹建中' : '暂无进行中扩张') + '</b></div>' +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">资本运作与银行授信（年化 3.85%）</b>' +
          '<div class="kvR" style="margin-top:4px"><span>当前贷款余额</span><b>' + _fmtC(_loanNow()) + '（日息 ' + _fmtC(dailyInt) + '）</b></div>' +
          '<div class="kvR"><span>新开 1 家门店参考投资</span><b>¥116,000（当前现金可开 ' + Math.floor(_cashNow() / 116000) + ' 家）</b></div>' +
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
          '<table class="pl" style="margin-top:4px"><tr><th>中心 · 负责人</th><th class="r">效率</th><th class="r">在岗/编</th><th class="r">预算</th><th class="r">待批</th></tr>' +
          deptRows.map(r => '<tr data-ceo-dp="' + r.dp.id + '" style="cursor:pointer"><td>' + r.dp.name + ' · <span style="color:var(--mut)">' + portraitImg(_lead(r.dp), 24) + ' ' + _lead(r.dp) + '</span></td><td class="r" style="color:' + (r.eff >= 90 ? '#7BC98F' : r.eff < 80 ? '#FF9D9D' : '#FFD98A') + '"><b>' + r.eff + '</b></td><td class="r">' + r.onJob + '/' + r.dp.hc + '</td><td class="r">' + r.dp.used + '%</td><td class="r">' + (r.apCnt || '—') + '</td></tr>').join('') +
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
        ['门店今日实时营收', _fmt(liveTodayRev), lastSet ? ('昨日全店实收 ' + _fmt(lastSet.rev)) : '今日尚未结算'],
        ['本月净利（按账目）', curM && curM.netC != null ? fmtWC(curM.netC) : '—', curM && curM.netC != null ? ('净利率 ' + curM.rate + '%' + (curM.source === 'estimate' ? ' · 估算' : ' · 已记 ' + curM.days + ' 天')) : '本月账目还没产生'],
        ['可用现金余额', _fmt(_cash), '贷款余额 ' + _fmt(_loan)],
        ['累计营收（开业至今）', cumRevC > 0 ? fmtWC(cumRevC) : '—', '年度已入账净利 ' + (dataMonths.length ? fmtWC(tot.netC) : '—') + (hasEst ? '（含估算月份）' : '')],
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
    el.innerHTML = '<h4>薪酬与五险一金核发 · 本月用工总支出 ' + fmt(sum.totalCost) + '</h4>' +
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
      const r = SIM.fileReturn(btn.dataset.fileRet);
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
    el.innerHTML = '<h4>合同审查与门店证照/租约合规</h4>' +
      (issues.length ? '<table class="pl"><tr><th>门店</th><th>合规风险项</th><th></th></tr>' + issues.map((s, i) => '<tr><td>' + s.name + '</td><td style="color:#FF9D9D">' + (s.cert !== '齐全' ? s.cert : ('租约 ' + s.lease)) + '</td><td class="r"><button class="actBtn" data-law-fix="' + s.id + '">合规处理</button></td></tr>').join('') + '</table>' : '<div class="cpNote">全部门店证照与租约均处于合规有效期内。</div>') +
      '<div style="margin-top:10px"><b style="font-size:12px;color:#FFD98A">高额/合同待审（' + contracts.length + ' 份）</b>' +
      (contracts.length ? contracts.slice(0, 3).map(c => '<div class="kvR"><span>' + c.no + ' · ' + c.title + '（' + _fmtL(c.amount || 0) + '）</span><button class="actBtn blue" data-law-ok="' + c.id + '">法务审签</button></div>').join('') : '<div class="cpNote" style="margin-top:4px">当前无积压待审合同。</div>') +
      '</div><div id="lawMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div><div id="lawBox" style="margin-top:14px"></div>';
    if (typeof renderLawContracts === 'function') { const _lw = el.querySelector('#lawBox'); if (_lw) renderLawContracts(_lw, (typeof BIZ !== 'undefined' ? BIZ : null), d); }
    el.querySelectorAll('[data-law-fix]').forEach(b => b.addEventListener('click', () => {
      const s = stores.find(x => x.id === +b.dataset.lawFix);
      if (s) { s.cert = '齐全'; s.lease = '2029 年后'; s.health = Math.min(100, (s.health || 85) + 3); }
      renderMod(el, d, mod);
      const mEl = (typeof $ === 'function') ? $('#lawMsg') : null; if (mEl) mEl.textContent = '✔ 已完成门店证照续期与租约备案，合规状态已更新。';
    }));
    el.querySelectorAll('[data-law-ok]').forEach(b => b.addEventListener('click', () => {
      if (typeof apprAct === 'function') apprAct(+b.dataset.lawOk, 'approve', '法务合规中心审查通过');
      renderMod(el, d, mod);
      const mEl = (typeof $ === 'function') ? $('#lawMsg') : null; if (mEl) mEl.textContent = '✔ 合同法务审查已签署通过。';
    }));
    return;
  }
  if (mod.sp === 'audcheck') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（专项审计与风控核查）。全局量 typeof 守卫；
    // 督办 owner 用审计总监郑丽娟（花名册无“周审”其人，与 twin.html v1.2.1 修复同步）。
    const _fmtA = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const hiBud = DEPTS.filter(x => x.used >= 70);
    const lossSt = ((typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : []).filter(s => (s.profit || 0) < 0 || (s.health || 90) < 80);
    const bigAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' && (a.amount || 0) >= 100000) : [];
    const items = [
      ...hiBud.map(x => ({ kind: '预算预警', target: x.name, desc: '本月预算已消耗 ' + x.used + '%', dept: x.name })),
      ...lossSt.map(s => ({ kind: '经营异常', target: s.name, desc: '利润 ' + _fmtA(s.profit) + ' · 健康度 ' + s.health + ' 分', dept: '运营管理中心' })),
      ...bigAppr.map(a => ({ kind: '大额审批', target: a.no + ' · ' + a.title, desc: '金额 ' + _fmtA(a.amount), dept: a.dept })),
    ];
    el.innerHTML = '<h4>专项审计与全公司风控扫描（发现 ' + items.length + ' 项）</h4>' +
      (items.length ? '<table class="pl"><tr><th>类别</th><th>审计对象</th><th>风险说明</th><th></th></tr>' + items.slice(0, 6).map((it, i) => '<tr><td><span class="pill warn">' + it.kind + '</span></td><td>' + it.target + '</td><td style="color:var(--mut);font-size:11.5px">' + it.desc + '</td><td class="r" id="audSt' + i + '"><button class="actBtn red" data-aud="' + i + '">专项核查</button></td></tr>').join('') + '</table>' : '<div class="cpNote">经审计扫描，各中心预算与大额支出均在受控范围内。</div>') +
      '<div id="audMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div><div id="ictrlBox" style="margin-top:14px"></div>';
    if (typeof renderInternalControl === 'function') { const _ic = el.querySelector('#ictrlBox'); if (_ic) renderInternalControl(_ic, (typeof BIZ !== 'undefined' ? BIZ : null), d); }
    el.querySelectorAll('[data-aud]').forEach(b => b.addEventListener('click', () => {
      const it = items[+b.dataset.aud];
      if (it && typeof XTASK !== 'undefined') XTASK.unshift({ name: '审计核查：' + it.target, dept: '审计风控中心', owner: '郑丽娟', due: (typeof gDay !== 'undefined' ? gDay : 0) + 3, pr: 0 });
      const stEl = (typeof $ === 'function') ? $('#audSt' + b.dataset.aud) : null; if (stEl) stEl.innerHTML = '<span class="pill">已立案</span>';
      const mEl = (typeof $ === 'function') ? $('#audMsg') : null; if (mEl && it) mEl.textContent = '✔ 已对「' + it.target + '」下发专项审计整改督办。';
    }));
    return;
  }
  if (mod.sp === 'diag') {
    el.innerHTML = '<h4>门店巡检 · 每天早上六点挨家看一遍</h4><table class="pl"><tr><th>门店</th><th>问题类型</th><th>诊断指标</th><th>优先级</th><th>责任人</th><th></th></tr>' + [['行无疆·北京1店', '营业额下滑', '近 7 天营收 -23% · 评分 3.6', '高', '华南区经理 陈志强'], ['行无疆·杭州1店', '原料损耗异常', '肉类损耗率 11.2%（标准 ≤7%）', '高', '华南区经理 陈志强'], ['行无疆·广州1店', '人工成本过高', '人工占比 31%（红线 28%）', '中', '华南区经理 陈志强'], ['行无疆·上海1店', '出餐效率下降', '平均出餐 16 分钟（标准 12）', '中', '华南区经理 陈志强']].map((r, i) => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td><span class="pill ' + (r[3] === '高' ? 'warn' : 'mid') + '">' + r[3] + '优先级</span></td><td>' + r[4] + '</td><td class="r" id="dgSt' + i + '"><button class="actBtn" data-dg="' + i + '">派单整改</button></td></tr>').join('') + '</table>';
    el.querySelectorAll('[data-dg]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dg; if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '门店经营整改：' + ['北京1店','杭州1店','广州1店','上海1店'][i], dept: '运营管理中心', owner: '陈志强', due: gDay + 2, pr: 0 }); $('#dgSt' + i).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已派单进督办 · 48h 内复查</span>'; }));
    return;
  }
  if (mod.sp === 'fraud') {
    el.innerHTML = '<h4>采购舞弊监控 · 价格 / 重复采购 / 关联交易</h4>' + [['价格异常', '大旺冻品冻品虾仁采购价较市场价高 18%，近 3 月累计多付约 ¥21,400', '高'], ['重复采购', 'PO-0831 与 PO-0836 同品类同数量间隔 2 天，疑似重复下单', '中'], ['关联交易疑似', '供应商「粤香调味」注册地址与采购员亲属公司相同，已移交审计风控中心', '高']].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span><span class="pill ' + (r[2] === '高' ? 'warn' : 'mid') + '">' + r[2] + '风险</span><span style="margin-left:auto" id="frSt' + i + '"><button class="actBtn red" data-fr="' + i + '">立案调查</button></span></div><div class="rc">' + r[1] + '</div></div>').join('');
    el.querySelectorAll('[data-fr]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.fr; if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '采购舞弊核查 #' + (i + 1), dept: '审计风控中心', owner: '审计总监', due: gDay + 3, pr: 0 }); $('#frSt' + i).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已立案 · 审计风控中心接手</span>'; }));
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
    const calc = () => { const n = Math.max(1, +$('#fcN').value || 0); const rows = [['店长', n, '1 人/店'], ['区域经理', Math.ceil(n / 8), '1 人 / 8 店'], ['厨师长', n, '1 人/店'], ['厨师', n * 3, '3 人/店'], ['服务员', n * 7, '7 人/店'], ['收银', n, '1 人/店'], ['储备培训周期', '约 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月', '分批入职']]; $('#fcOut').innerHTML = rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><span>' + r[2] + '</span><b>' + (typeof r[1] === 'number' ? r[1] + ' 人' : r[1]) + '</b></div>').join('') + '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:8px">当前储备：店长 9 人（缺口 ' + Math.max(0, n - 9) + '）· 建议提前 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月启动招聘与培训。</div>'; };
    $('#fcN').addEventListener('input', calc); calc();
    return;
  }
  if (mod.sp === 'monitor') {
    const fixed = !!el.dataset.itFixed;
    const backed = el.dataset.itBackupDay == gDay;
    el.innerHTML = '<h4>7×24 运行监控</h4>' + [['核心业务系统（收银/点单）', '正常 · 可用性 99.95%', ''], ['门店网络（' + (typeof GAME_STORES !== 'undefined' ? GAME_STORES : 68) + ' 店）', '全部在线', ''], ['数据库与备份', backed ? '刚刚完成异地双活备份' : '正常 · 今日备份待执行', backed ? '' : 'mid'], ['云资源（23 台）', '利用率 61%', ''], ['安全监控', '本月拦截异常登录 14 次', 'mid'], ['故障工单', fixed ? '已远程修复 · 打印机恢复在线' : '行无疆·天河城店打印机离线 · 待处理', fixed ? '' : 'mid']].map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] ? ' style="color:#F5C86B"' : ' style="color:#7BC98F"') + '>' + r[1] + '</b></div>').join('') +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="actBtn" id="itFixBtn"' + (fixed ? ' disabled' : '') + '>' + (fixed ? '设备已恢复' : '远程修复故障设备') + '</button><button class="actBtn blue" id="itBakBtn">立即容灾备份</button><span id="itMsg" style="font-size:12px;color:#7BC98F;font-weight:800;align-self:center"></span></div>';
    $('#itFixBtn').addEventListener('click', () => { el.dataset.itFixed = '1'; if (typeof SIM !== 'undefined' && SIM.log) SIM.log('运维', '信息技术中心远程修复天河城店收银打印机故障'); renderMod(el, d, mod); $('#itMsg').textContent = '✔ 故障工单已闭环'; });
    $('#itBakBtn').addEventListener('click', () => { el.dataset.itBackupDay = String(gDay); if (typeof SIM !== 'undefined' && SIM.log) SIM.log('运维', '信息技术中心完成全库异地容灾备份'); renderMod(el, d, mod); $('#itMsg').textContent = '✔ 异地双份备份完成'; });
    return;
  }
  if (mod.sp === 'veto') {
    el.innerHTML = '<h4>独立否决权 · 重大食品安全隐患</h4><div class="revCard" style="margin:8px 0;border-color:rgba(255,107,107,.5)"><div class="rh"><span>行无疆·北京1店 · 后厨卫生评分 58 分（红线 70）</span><span class="pill warn">重大隐患</span></div><div class="rc">巡检发现：生熟混放、留样缺失 2 天、冷藏温度超标 3 次。质量安全中心可不经运营审批，直接触发停业整顿。</div><div style="margin-top:9px" id="vtZone"><button class="actBtn red" id="vtBtn">触发停业整顿</button></div></div><div style="font-size:12px;color:var(--mut);font-weight:700">本年度已行使否决权 1 次（行无疆·白云店冷库故障停业 1 天），复查通过后恢复营业。</div><div id="qaBox" style="margin-top:14px"></div>';
    if (typeof renderFoodSafety === 'function') { const _qa = el.querySelector('#qaBox'); if (_qa) renderFoodSafety(_qa, (typeof BIZ !== 'undefined' ? BIZ : null), d); }
    $('#vtBtn').addEventListener('click', () => { const bj = (BIZ.storesX || []).find(s => s.name.indexOf('北京1店') >= 0); if (bj) bj.status = '停业整顿'; if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '北京1店食品安全停业整改', dept: '质量安全中心', owner: '孙丽', due: gDay + 2, pr: 0 }); if (window.CITYREAL && CITYREAL.refreshPins) CITYREAL.refreshPins(); $('#vtZone').innerHTML = '<span style="color:#FF9D9D;font-weight:900;font-size:13px">⛔ 已停业整顿 · 门店已停止接单并下发整改任务</span>'; });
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
      const yrs = [1, 3, 5].map(y => { const stores = 68 + o * y; const revPer = 286.4 * 12 / 68 * Math.pow(1 - rent * .35 - lab * .3 - mat * .3, y); const profit = stores * revPer * (13.2 / 286.4) * Math.pow(1 - (rent + lab + mat) * .12, y); /* 新利润率（RUN-5 定案）：净利润 13.2 / 营收 286.4（万元），约 4.6%，不再用旧 9.8% */ return [y, stores, Math.round(profit)]; });
      $('#simOut').innerHTML = yrs.map(r => '<div class="kvR"><span>' + r[0] + ' 年后 · 门店 ' + r[1] + ' 家</span><span style="flex:1;margin:0 14px"><span class="bar2" style="display:block"><i style="width:' + Math.min(100, r[2] / 30) + '%"></i></span></span><b>年利润 ¥' + r[2].toLocaleString() + ' 万</b></div>').join('') + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">按当前趋势推算的结果，仅供参考。</div>';
    };
    ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach(id => $('#' + id).addEventListener('input', calc)); calc();
    return;
  }
  if (mod.sp === 'tickets') {
    el.innerHTML = '<h4>客诉工单队列（今日）</h4>' + [['#CS-2214 · 行无疆·天河城店', '外卖洒漏 · 已致歉并补发', '普通', true], ['#CS-2211 · 行无疆·北京1店', '出餐等待 40 分钟 · 要求赔偿', '重大', false], ['#CS-2209 · 行无疆·广州2店', '会员积分未到账', '普通', false], ['#CS-2205 · 行无疆·白云店', '建议增加儿童餐椅', '建议', true]].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span>' + (r[2] === '重大' ? '<span class="pill warn">重大客诉</span>' : '<span class="pill">' + r[2] + '</span>') + '<span style="margin-left:auto" id="tkSt' + i + '">' + (r[3] ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已闭环</span>' : '<button class="actBtn" data-tk="' + i + '">处理闭环</button>') + '</span></div><div class="rc">' + r[1] + '</div></div>').join('');
    el.querySelectorAll('[data-tk]').forEach(b => b.addEventListener('click', () => {
      const idx = +b.dataset.tk;
      const stNames = ['天河城店', '北京1店', '广州2店', '白云店'];
      const st = (BIZ.storesX || []).find(s => s.name.indexOf(stNames[idx]) >= 0);
      if (st) st.rating = Math.min(5, +(Number(st.rating || 4.2) + 0.1).toFixed(1));
      if (typeof SIM !== 'undefined' && SIM.log) SIM.log('客服', '客户服务中心闭环工单 #' + idx + '，门店口碑回升');
      $('#tkSt' + idx).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已闭环 · 口碑与满意度回升</span>';
    }));
    return;
  }
  el.innerHTML = '<h4>' + mod.t + '</h4>';
}
