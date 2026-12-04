/* ================= 总部管理 · 企业级组织运营系统 ================= */
const DEPTS = [
  { id: 'ceo', icon: '👑', name: 'CEO 办公室', lead: '林静姝 · 董事会秘书', hc: 8, budget: 42, used: 46, eff: 96,
    kpis: [['待批事项', '6 件'], ['年度战略目标', '达成 78%'], ['董事会决议', '12 项'], ['重点督办', '4 项']],
    mods: [{ t: 'CEO 经营指挥中枢', sp: 'ceohub' }, { t: '战略目标追踪', rows: [['全国门店 100 家', '68 家 · 68%', 'mid'], ['年营收 ¥3 亿', '¥1.93 亿 · 64%', 'mid'], ['新一线城市全覆盖', '11 / 15 城', ''], ['数字化覆盖率', '92%', '']] }, { t: '决议与督办', rows: [['新总部大楼购置', '法务审核中', 'mid'], ['华东大区组织调整', '已通过 · 执行中', ''], ['年度预算 V2 修订', '待董事会表决', 'mid']] }],
    appr: [['华东大区 Q3 预算追加 ¥120 万', '财务管理中心'], ['新总部大楼购置合同终稿', '法务合规中心']],
    proj: [['集团五年战略规划', 62], ['组织架构升级（13 中心）', 85]] },
  { id: 'ops', icon: '🎯', name: '运营管理中心', lead: '王建国 · 运营总监', hc: 46, budget: 182, used: 64, eff: 92,
    kpis: [['直营门店', '68 家'], ['门店平均健康度', '88.6 分'], ['本月巡店完成', '61 / 68 家'], ['异常门店', '3 家']],
    mods: [{ t: '门店经营诊断系统', sp: 'diag' }, { t: '区域运营', rows: [['华南大区（广州/深圳）', '32 家 · 健康度 90.1', ''], ['华东大区（上海/杭州）', '21 家 · 健康度 87.4', ''], ['华北大区（北京）', '15 家 · 健康度 86.9', ''], ['区域经理绩效（月）', '华南 A · 华东 B+ · 华北 B', '']] }, { t: '营业标准与评级', rows: [['门店评级 S 级', '9 家', ''], ['门店评级 A 级', '31 家', ''], ['门店评级 C 级（整改中）', '3 家', 'warn'], ['出餐标准时长', '≤ 12 分钟 · 达标率 94%', '']] }, { t: '菜品研发', sp: 'dishes' }],
    appr: [['行无疆·北京1店关停调整方案', '区域运营'], ['行无疆·天河城店营业时间延长申请', '门店']],
    proj: [['门店标准化手册 V3', 74], ['店长轮训计划', 48]] },
  { id: 'scm', icon: '🚚', name: '供应链中心', lead: '赵天宇 · 供应链总监', hc: 28, budget: 264, used: 71, eff: 88,
    kpis: [['合作供应商', '26 家'], ['采购成本指数', '101.2'], ['冷链准时率', '98.2%'], ['库存周转', '9.6 天']],
    mods: [{ t: '采购舞弊监控', sp: 'fraud' }, { t: '供应商管理', rows: [['主力供应商', '9 家 · 准时率 98%+', ''], ['本月准入审核', '3 家待审', 'mid'], ['评级淘汰预警', '1 家（大旺冻品）', 'warn'], ['平均账期', '38 天', '']] }, { t: '仓储与冷链', rows: [['中央仓库存健康', '青菜告急 · 已自动补货', 'mid'], ['冷链在途', '7 车 · 温度异常 0', ''], ['配送路线优化', '本周节省 412 公里', '']] }],
    appr: [['PO-2026-0841 肉类采购 ¥28,600', '采购部'], ['新供应商「粤西禽业」准入', '品控部']],
    proj: [['华东区域仓选址', 35], ['批次追溯系统上线', 67]] },
  { id: 'mkt', icon: '📣', name: '品牌营销中心', lead: '孙悦 · 品牌总监', hc: 22, budget: 220, used: 83, eff: 90,
    kpis: [['会员总数', '124,380'], ['本月营销 ROI', '3.8×'], ['品牌舆情', '正面 87%'], ['活动进行中', '6 个']],
    mods: [{ t: '营销实验系统（A/B）', sp: 'abtest' }, { t: '品牌与舆情', rows: [['品牌视觉规范 V4', '执行率 96%', ''], ['社交媒体粉丝', '抖音 42 万 · 小红书 18 万', ''], ['舆情预警', '1 条待处理（差评发酵）', 'warn'], ['竞品情报', '粤陈记新开旗舰店', 'mid']] }, { t: '会员运营', rows: [['复购率（30 天）', '41%', ''], ['储值余额', '¥386 万', ''], ['流失预警会员', '2,140 人', 'mid']] }],
    appr: [['国庆全国活动预算 ¥86,000', '市场部'], ['新品上市推广方案', '产品部']],
    proj: [['品牌升级 V4 视觉', 58], ['会员分层运营体系', 71]] },
  { id: 'fin', icon: '💰', name: '财务管理中心', lead: '郑会计 · 财务总监', hc: 14, budget: 86, used: 48, eff: 95,
    kpis: [['现金余额', '¥265,700'], ['本月净利润率', '9.8%'], ['应付账款', '¥412 万'], ['贷款余额', '¥180 万']],
    mods: [{ t: '三级财务核算', rows: [['总部汇总', '费用率 11.2% · 预算内', ''], ['华南大区', '利润率 11.4%', ''], ['华东大区', '利润率 9.6%', ''], ['门店逐店', '单店盈亏全覆盖 · 可追溯至交易', '']] }, { t: '三大报表与资金', rows: [['利润表（本月）', '实时值见「月度 / 年度经营总表」', ''], ['资产负债表', '资产负债率 38%', ''], ['现金流量表', '实时值见「月度 / 年度经营总表」', ''], ['银行贷款', '经营贷 ¥180 万 · 利率 3.85%', 'mid']] }, { t: '月度 / 年度经营总表', sp: 'finreport' }, { t: '税务筹划与申报', sp: 'tax' }, { t: '薪酬与五险一金核发', sp: 'payroll' }, { t: '银行与融资', sp: 'bankfin' }, { t: '企业信用', sp: 'credit' }, { t: '企业估值', sp: 'valuation' }],
    appr: [['市场部 Q3 投放报销 ¥42,300', '品牌营销中心'], ['拓展部装修款拨付 ¥210,000', '拓展建设中心']],
    proj: [['三级核算系统升级', 44], ['全面预算管理落地', 59]] },
  { id: 'hr', icon: '👥', name: '人力资源中心', lead: '林小梅 · HR 总监', hc: 11, budget: 64, used: 52, eff: 89,
    kpis: [['全公司员工', '515 人'], ['月度流失率', '2.1%'], ['编制满足率', '94%'], ['储备店长', '9 人']],
    mods: [{ t: '人力资源预测系统', sp: 'forecast' }, { t: '五险一金与企业年金', sp: 'benefits' }, { t: '招聘与编制', rows: [['本月招聘需求', '23 人 · 已到岗 15', 'mid'], ['关键岗位缺口', '区域经理 1 · 厨师长 2', 'warn'], ['劳动合同到期', '本月 7 份待续签', 'mid']] }, { t: '绩效与梯队', rows: [['绩效优秀率', '31%', ''], ['店长继任梯队', '9 人储备 · 覆盖率 82%', ''], ['培训完成率', '91%', '']] }],
    appr: [['华东大区区域经理任命', '运营管理中心'], ['秋季校招计划（30 人）', '招聘部']],
    proj: [['人才梯队与继任计划', 53], ['岗位技能认证体系', 66]] },
  { id: 'it', icon: '💻', name: '信息技术中心', lead: '陈工 · 技术总监', hc: 9, budget: 118, used: 66, eff: 87,
    kpis: [['系统可用性', '99.95%'], ['门店在线率', '100%'], ['待处理工单', '7 单'], ['安全事件', '本月 0 起']],
    mods: [{ t: '7×24 运行监控', sp: 'monitor' }, { t: '系统与资产', rows: [['核心业务系统', '收银/供应链/会员 · 运行中', ''], ['服务器与云资源', '23 台 · 利用率 61%', ''], ['数据备份', '今日已完成 · 异地双份', ''], ['软件版本', '门店端 v23 · 待推送 v24', 'mid']] }],
    appr: [['门店收银系统 v24 推送', '产品部'], ['新服务器采购 ¥36,000', '运维部']],
    proj: [['数据中台建设', 41], ['灾备演练（季度）', 80]] },
  { id: 'exp', icon: '🏗', name: '拓展建设中心', lead: '刘志强 · 拓展总监', hc: 12, budget: 310, used: 58, eff: 90,
    kpis: [['在建门店', '4 家'], ['候选铺位库', '86 个'], ['本年已开业', '11 家'], ['平均回本周期', '14.2 个月']],
    mods: [{ t: '选址评估与工程督办', sp: 'expops' }, { t: '选址与商圈（与城市地图联动）', rows: [['行无疆·科学城·万达广场店', '评分 91 · 已立项', ''], ['行无疆·番禺·大学城北亭店', '评分 86 · 待立项会', 'mid'], ['候选地址库', '86 个 · 本周新增 5', ''], ['租赁合同到期', '2 家门店 2026 年到期', 'warn']] }, { t: '工程建设', rows: [['行无疆·杭州湖滨店装修', '82% · 预计 6 天完工', ''], ['行无疆·成都太古里店', '图纸审核中', 'mid'], ['工程质量验收', '本月 2 家通过', ''], ['装修费用审核', '平均节约 6.3%', '']] }],
    appr: [['行无疆·科学城店租赁合同签署', '法务合规中心'], ['行无疆·杭州店装修尾款 ¥96,000', '工程部']],
    proj: [['2027 拓展规划（+40 店）', 47], ['门店翻新标准 V2', 63]] },
  { id: 'qa', icon: '🛡', name: '质量安全中心', lead: '周敏 · 品控总监', hc: 10, budget: 58, used: 55, eff: 93,
    kpis: [['门店质量均分', '91.2 分'], ['本月巡检', '64 / 68 家'], ['食品安全事件', '0 起'], ['整改关闭率', '96%']],
    mods: [{ t: '独立否决权 · 重大隐患处置', sp: 'veto' }, { t: '质量巡检与追溯', rows: [['食品留样合规率', '99.2%', ''], ['冷藏温度监控', '68 店在线 · 异常 1 次已处理', ''], ['批次追溯覆盖', '100%（供应商→门店）', ''], ['员工健康证', '3 人待续期', 'warn']] }, { t: '投诉与抽检', rows: [['食品投诉（本月）', '5 起 · 已闭环 4', 'mid'], ['产品质量抽检', '合格率 98.6%', '']] }],
    appr: [['行无疆·北京1店整改复查结论', '巡检组'], ['新供应商准入品控意见', '供应链中心']],
    proj: [['食安追溯二期', 72], ['明厨亮灶全覆盖', 55]] },
  { id: 'law', icon: '⚖️', name: '法务合规中心', lead: '吴律师 · 法务总监', hc: 6, budget: 48, used: 43, eff: 94,
    kpis: [['合同在管', '312 份'], ['证照有效', '全部有效'], ['诉讼仲裁', '2 起进行中'], ['到期提醒', '5 份 / 30 天']],
    mods: [{ t: '合同审查与证照合规', sp: 'lawreview' }, { t: '合同与证照', rows: [['食品经营许可证', '68 店全部有效', ''], ['租赁合同到期（30 天内）', '行无疆·天河城店等 2 份', 'warn'], ['商标续展', '「行无疆」商标 2027 年到期', 'mid'], ['供应商合同审核', '本月 9 份', '']] }, { t: '法律事务', rows: [['劳动争议', '1 起调解中', 'mid'], ['诉讼仲裁', '租赁纠纷 1 · 商标异议 1', 'mid'], ['监管政策跟踪', '新《食品安全法》细则解读中', '']] }],
    appr: [['行无疆·科学城店租赁合同终稿', '拓展建设中心'], ['外包保洁服务协议', '行政部']],
    proj: [['合同电子化归档', 69], ['合规培训全员覆盖', 51]] },
  { id: 'aud', icon: '🔍', name: '审计风控中心', lead: '郑丽娟 · 审计总监（独立汇报董事会）', hc: 7, budget: 52, used: 39, eff: 95,
    kpis: [['在审项目', '5 个'], ['审计问题整改率', '89%'], ['资金异常监控', '实时'], ['举报渠道', '畅通 · 本月 2 件']],
    mods: [{ t: '专项审计与风控核查', sp: 'audcheck' }, { t: '专项审计', rows: [['采购专项审计', '进行中 · 抽查 26 家供应商', 'mid'], ['门店经营审计', '华南区已完成 · 问题 7 项', ''], ['库存盘点审计', '差异率 0.8%', ''], ['工程项目审计', '行无疆·杭州店结算审计待启动', 'mid']] }, { t: '风险监控', rows: [['资金异常', '1 笔大额夜间转账待核实', 'warn'], ['供应商关联风险', '1 家疑似关联交易', 'warn'], ['权限使用审计', '超权限操作 0 次', ''], ['舞弊举报处理', '2 件 · 已立案 1', 'mid']] }],
    appr: [['采购审计报告发布', '审计部'], ['门店审计问题整改延期申请', '运营管理中心']],
    proj: [['内控评价体系', 57], ['风控数据看板', 45]] },
  { id: 'str', icon: '📊', name: '战略数据中心', lead: '数据总监 · 沈亦舟', hc: 12, budget: 96, used: 61, eff: 91,
    kpis: [['年度目标达成', '78%'], ['市场份额（广州）', '6.8%'], ['数据仓库', '覆盖 14 域'], ['决策报告', '本月 9 份']],
    mods: [{ t: '经营情景模拟', sp: 'sim' }, { t: '市场与预测', rows: [['全国餐饮市场', '规模 +5.4% · 快餐品类 +7.1%', ''], ['扩张预测', '按当前速度 2027 年达 96 家', ''], ['企业估值', '¥4.2 亿 · +18%', ''], ['竞品份额变化', '粤陈记 +0.4pt 需关注', 'mid']] }],
    appr: [['Q4 经营决策报告发布', '数据部'], ['新城市进入评估（武汉）', '战略部']],
    proj: [['经营数据仓库二期', 64], ['管理驾驶舱升级', 77]] },
  { id: 'cs', icon: '🎧', name: '客户服务中心', lead: '客服总监 · 何晓彤', hc: 18, budget: 72, used: 57, eff: 88,
    kpis: [['客户满意度', '94.6%'], ['今日工单', '126 单'], ['重大客诉', '1 起处理中'], ['平均响应', '3.2 分钟']],
    mods: [{ t: '客诉工单队列', sp: 'tickets' }, { t: '服务质量', rows: [['门店服务评分', '4.5 / 5 · 行无疆·天河城店最高', ''], ['客户流失预警', '高价值会员 86 人待回访', 'mid'], ['退款赔偿（本月）', '¥8,420 · 审批合规', ''], ['服务知识库', '428 条 · 本周更新 12', '']] }],
    appr: [['重大客诉赔偿 ¥2,000', '客服部'], ['会员回访外包方案', '运营部']],
    proj: [['智能客服系统', 38], ['满意度调研体系', 70]] },
  { id: 'dlv', icon: '🚚', name: '配送管理中心', lead: '周建军 · 配送总监', hc: 16, budget: 96, used: 58, eff: 89,
    kpis: [['今日配送', '—'], ['准时率', '—'], ['在途订单', '—'], ['复购率', '—']],
    mods: [{ t: '实时配送地图', sp: 'dlvmap' }, { t: '订单调度', sp: 'dlvorders' }, { t: '运力管理', sp: 'dlvcapacity' }, { t: '配送区域', sp: 'dlvzones' }, { t: '配送时效', sp: 'dlvtimeliness' }, { t: '配送费用', sp: 'dlvfees' }, { t: '配送质量', sp: 'dlvquality' }, { t: '服务商管理', sp: 'dlvproviders' }, { t: '数据分析', sp: 'dlvanalysis' }],
    appr: [['顺丰同城季度账单核对', '财务部'], ['行无疆·天河城店配送范围扩大申请', '门店']],
    proj: [['骑手排班优化', 42], ['配送范围全市覆盖', 63]] },
];
let curDept = null;
function deptById(id) { return DEPTS.find(d => d.id === id); }
function apprCount() { return DEPTS.reduce((n, d) => n + d.appr.length, 0); }
function secHQ(B, tab) {
  $('#sheetTitle').textContent = '行无疆总部'; $('#sheetSub').textContent = '14 大中心'; $('#sheetCrumb').textContent = '';
  if (tab === '总部总览') curDept = null;
  if (tab === '组织架构') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心'], tab); return hqOrg(B); }
  if (tab === '审批中心') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心'], tab); return hqApprovals(B); }
  if (curDept) { setTabs(['总部总览', '组织架构', '审批中心'], ''); return deptWorkbench(B, curDept, 0); }
  setTabs(['总部总览', '组织架构', '审批中心'], '总部总览');
  $('#sheetSub').textContent = '14 大中心';
  const totHc = DEPTS.reduce((n, d) => n + d.hc, 0), totBud = DEPTS.reduce((n, d) => n + d.budget, 0);
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>🏛 行无疆总部 · Lv.4</h4><div style="display:flex;gap:26px;font-size:12.5px;color:var(--mut);font-weight:700;flex-wrap:wrap"><span>办公评分 <b style="color:#fff">86 分</b></span><span>效率加成 <b style="color:#7BC98F">+14%</b></span><span>总部员工 <b style="color:#fff">' + totHc + ' 人</b></span><span>部门月预算 <b style="color:#fff">¥' + totBud + ' 万</b></span><span>待审批汇总 <b style="color:#F5C86B">' + apprCount() + ' 件</b></span><span style="margin-left:auto">距 Lv.5 还差 1,240 经验</span></div><div class="progWrap"><i style="width:72%"></i></div></div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">' + DEPTS.map(d => '<div class="dept glass" data-dept="' + d.id + '" style="cursor:pointer"><div class="dt2">' + d.icon + ' ' + d.name + '</div><div class="dm">' + d.lead.split(' · ')[0] + ' · ' + d.hc + ' 人 · 效率 ' + d.eff + '</div><div class="bar2 blue"><i style="width:' + d.eff + '%"></i></div><div style="display:flex;justify-content:space-between;font-size:10.8px;color:var(--mut);font-weight:700;margin-top:5px"><span>预算消耗 ' + d.used + '%</span><span>' + (d.appr.length ? '待审批 ' + d.appr.length + ' 件' : '无待审批') + '</span><span style="color:#F5C86B">进入工作台 →</span></div></div>').join('') + '</div>';
  B.querySelectorAll('[data-dept]').forEach(c => c.addEventListener('click', () => { curDept = deptById(c.dataset.dept); deptWorkbench(B, curDept, 0); }));
}
function hqOrg(B) {
  B.innerHTML = '<div class="miniCard glass"><h4>组织架构</h4><div class="orgTree">' +
    '<div class="orgNode gold">创始人 · 陈默<small>持股 68% · 董事长</small></div><div class="orgLink"></div>' +
    '<div class="orgNode">CEO 办公室<small>战略 / 督办 / 董事会 · 8 人</small></div><div class="orgLink"></div>' +
    '<div class="orgRow">' + DEPTS.slice(1, 7).map(d => '<div class="orgNode" style="font-size:11.6px;padding:6px 9px">' + d.name.replace('管理中心', '中心').replace('中心', '') + '<small>' + d.hc + ' 人</small></div>').join('') + '</div><div style="height:8px"></div>' +
    '<div class="orgRow">' + DEPTS.slice(7).map(d => '<div class="orgNode" style="font-size:11.6px;padding:6px 9px">' + d.name.replace('管理中心', '中心').replace('与食品安全中心', '安全中心').replace('中心', '') + '<small>' + d.hc + ' 人</small></div>').join('') + '</div><div class="orgLink"></div>' +
    '<div class="orgRow">' + [['华南大区', '广州 8 店 · 深圳 3 店'], ['华东大区', '上海 6 店 · 杭州筹备'], ['华北大区', '北京 5 店']].map(d => '<div class="orgNode" style="font-size:12.3px;padding:7px 13px;background:rgba(123,201,143,.13);border-color:rgba(123,201,143,.45)">' + d[0] + '<small style="color:#7BC98F">' + d[1] + '</small></div>').join('') + '</div></div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">审计风控中心独立向董事会汇报；质量安全中心对门店握有停业否决权；其余中心向 CEO 办公室汇报。</div></div>';
}
function hqApprovals(B) {
  const items = [];
  DEPTS.forEach(d => d.appr.forEach((a, i) => items.push({ d, a, i })));
  B.innerHTML = '<div class="miniCard glass"><h4>📥 审批中心（跨部门）</h4>' + items.map((x, n) => '<div class="kvR" id="apRow' + n + '"><span><span class="pill" style="margin-right:8px">' + x.d.icon + ' ' + x.d.name + '</span>' + x.a[0] + '</span><span style="display:flex;gap:7px;align-items:center"><small style="color:var(--mut)">来自 ' + x.a[1] + '</small><button class="actBtn" data-ap="' + n + '">批准</button><button class="actBtn red" data-rj="' + n + '">驳回</button></span></div>').join('') + '<div id="apMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>';
  const done = (n, ok) => { const it = items[n]; const ix = DEPTS.find(d => d.id === it.d.id).appr.indexOf(it.a); if (ix >= 0) DEPTS.find(d => d.id === it.d.id).appr.splice(ix, 1); const row = $('#apRow' + n); if (row) row.innerHTML = '<span style="color:' + (ok ? '#7BC98F' : '#FF9D9D') + '">' + (ok ? '✔ 已批准' : '✘ 已驳回') + ' · ' + it.a[0] + '</span>'; $('#apMsg').textContent = '剩余待审批 ' + apprCount() + ' 件。'; };
  B.querySelectorAll('[data-ap]').forEach(b => b.addEventListener('click', () => done(+b.dataset.ap, true)));
  B.querySelectorAll('[data-rj]').forEach(b => b.addEventListener('click', () => done(+b.dataset.rj, false)));
}
function deptWorkbench(B, d, modIx) {
  $('#sheetSub').textContent = d.name;
  const mod = d.mods[modIx] || d.mods[0];
  B.innerHTML = '<button class="actBtn blue" id="bkHub" style="margin-bottom:10px">← 返回总部总览</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="font-size:16.5px;font-weight:900;color:#FFF3D6">' + d.icon + ' ' + d.name + '</div><div style="font-size:12px;color:var(--mut);font-weight:700">负责人 ' + d.lead + ' · 编制 ' + d.hc + ' 人 · 部门效率 ' + d.eff + '</div><div style="margin-left:auto;font-size:12px;color:var(--mut);font-weight:700">月预算 ¥' + d.budget + ' 万 · 已消耗 ' + d.used + '%</div></div><div class="bar2" style="margin-top:8px"><i style="width:' + d.used + '%"></i></div></div>' +
    '<div class="kpiRow">' + d.kpis.map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v" style="font-size:19px">' + x[1] + '</div></div>').join('') + '</div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px">' + d.mods.map((m, i) => '<button class="actBtn' + (i === modIx ? '' : ' blue') + '" data-mod="' + i + '">' + m.t + '</button>').join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.9fr 1fr;align-items:start"><div class="miniCard glass" id="modBody"></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>📥 本部门待审批（' + d.appr.length + '）</h4><div id="dAppr">' + (d.appr.length ? d.appr.map((a, i) => '<div class="kvR" id="daRow' + i + '"><span>' + a[0] + '<br><small style="color:var(--mut)">来自 ' + a[1] + '</small></span><button class="actBtn" data-dap="' + i + '">批准</button></div>').join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">暂无待审批</div>') + '</div></div>' +
    '<div class="miniCard glass"><h4>🚧 本部门项目</h4>' + d.proj.map(p => '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:8px">' + p[0] + ' · ' + p[1] + '%</div><div class="bar2 blue"><i style="width:' + p[1] + '%"></i></div>').join('') + '</div></div></div>';
  $('#bkHub').addEventListener('click', () => { curDept = null; renderSection('hq', '总部总览'); });
  B.querySelectorAll('[data-mod]').forEach(b => b.addEventListener('click', () => deptWorkbench(B, d, +b.dataset.mod)));
  B.querySelectorAll('[data-dap]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dap; d.appr.splice(i, 1); deptWorkbench(B, d, modIx); }));
  renderMod($('#modBody'), d, mod);
}
function renderMod(el, d, mod) {
  if (!mod.sp) {
    if (d.id === 'str') {
      mod.rows.forEach(function (r) {
        if (r[0] === '企业估值') {
          var vs = (typeof valLatestSummary === 'function') ? valLatestSummary() : null;
          var _fmtV = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
          r[1] = vs ? (_fmtV(vs.midC / 100) + ' · ' + (vs.dateLabel || '')) : '尚未估值';
        }
      });
    }
    el.innerHTML = '<h4>' + mod.t + '</h4>' + mod.rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] === 'warn' ? ' style="color:#FF9D9D"' : r[2] === 'mid' ? ' style="color:#F5C86B"' : '') + '>' + r[1] + '</b></div>').join(''); return; }
  if (mod.sp === 'bankfin') {
    if (typeof bankFinanceHome === 'function') { bankFinanceHome(el, null, d); return; }
    el.innerHTML = '<h4>银行与融资</h4><div style="font-size:12px;color:var(--mut);font-weight:700">暂未加载。</div>';
    return;
  }
  if (mod.sp === 'credit') {
    if (typeof creditCenterHome === 'function') { creditCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>企业信用</h4><div style="font-size:12px;color:var(--mut);font-weight:700">信用账本还没就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'valuation') {
    if (typeof valRenderReportPage === 'function') { valRenderReportPage(el, d, mod); return; }
    el.innerHTML = '<h4>企业估值</h4><div style="font-size:12px;color:var(--mut);font-weight:700">估值报告尚未就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'dishes') {
    if (typeof dishPanelHTML === 'function') { el.innerHTML = dishPanelHTML(); return; }
    el.innerHTML = '<h4>菜品研发</h4><div style="font-size:12px;color:var(--mut);font-weight:700">研发组还没组起来，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'finreport') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（月度 / 年度经营总表，沿用 v1.2 移植）。只补这一支，
    // 不动其他分支；全局量全部 typeof 守卫，沙箱里缺失时用 fallback，不抛错。
    const _fmt = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const _cash = (typeof GAME_CASH !== 'undefined') ? GAME_CASH : 0;
    const _loan = (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : 0;
    const _stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const _gs = (typeof GAME_STORES !== 'undefined' ? GAME_STORES : 68);
    const curYm = (typeof SIM !== 'undefined' && SIM._taxYm) ? SIM._taxYm(SIM.day) : { y: 2026, m: 12, q: 4 };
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
        '<div style="display:flex;align-items:center;margin-bottom:6px"><b style="font-size:12.5px;color:#FFD98A">单店实时损益表（随模拟实时刷新）</b><span style="margin-left:auto;font-size:11px;color:var(--mut)">点击门店可看详情</span></div>' +
        '<div id="frStoreTbl" style="max-height:220px;overflow:auto"></div>' +
      '</div>' +
    '</div>';

    let _frChart = null;
    const updateFinReport = () => {
      if (!document.getElementById('finRepWrap')) return;
      el.dataset.frMode = mode; el.dataset.frDays = String(winDays);
      $('#frBtnM').className = 'actBtn ' + (mode === 'month' ? '' : 'blue');
      $('#frBtnY').className = 'actBtn ' + (mode === 'year' ? '' : 'blue');
      $('#frDaysBtns').querySelectorAll('button').forEach(b => { b.className = 'actBtn ' + (+b.dataset.frd === winDays ? '' : 'blue'); });
      $('#frTitle').textContent = curYm.y + '年' + (mode === 'month' ? '月度经营总表' : '年度经营总表（分季）') + ' · 实时联动';

      const stores = _stores;
      const scale = _gs / Math.max(1, stores.length);
      const liveTodayRev = (typeof SIM !== 'undefined' && SIM.today) ? (SIM.today.rev || 0) : 0;
      const dayRevSum = stores.reduce((n, s) => n + (s.revenue || 0), 0);
      const dayProfSum = stores.reduce((n, s) => n + (s.profit || 0), 0);
      const liveNetRate = dayRevSum > 0 ? +(dayProfSum / dayRevSum * 100).toFixed(1) : 0;

      const baseMRev = Math.max(100000, Math.round(dayRevSum * scale * 30));
      const paySum = (typeof SIM !== 'undefined' && SIM.calcPayrollSummary) ? SIM.calcPayrollSummary() : null;
      const hqLab = paySum ? paySum.totalCost : 687000;
      const storeLab = stores.reduce((n, s) => n + ((s.staff || 10) * 150 * 30), 0) * scale;
      const baseRent = stores.reduce((n, s) => n + ((s.area || 180) * 120), 0) * scale;

      const mkMonth = (mIdx, isCur) => {
        const season = [0.95, 0.96, 1.0, 1.02, 1.05, 1.06, 1.08, 1.06, 1.03, 1.0, 0.97, 0.95][mIdx];
        const rev = Math.round(baseMRev * (isCur ? 1 : season)) + (isCur ? Math.round(liveTodayRev * scale) : 0);
        const food = Math.round(rev * 0.38);
        const labor = Math.round(hqLab * 0.35 + storeLab);
        const util = Math.round(rev * 0.06);
        const other = Math.round(rev * 0.125);
        const opsCost = Math.round(baseRent + util + other);
        const tx = (typeof SIM !== 'undefined' && SIM.calcTax) ? SIM.calcTax({ rev, food, rent: baseRent, labor, util, other }).totalTax : Math.round(rev * 0.024);
        const net = rev - food - labor - opsCost - tx;
        return { m: mIdx + 1, rev, food, labor, rent: baseRent, util, other, opsCost, tx, net, rate: rev > 0 ? +(net / rev * 100).toFixed(1) : 0, isCur };
      };
      const months = Array.from({ length: 12 }, (_, i) => mkMonth(i, i + 1 === curYm.m));
      const curM = months[curYm.m - 1] || months[0];
      const tot = months.reduce((a, r) => ({ rev: a.rev + r.rev, food: a.food + r.food, labor: a.labor + r.labor, opsCost: a.opsCost + r.opsCost, tx: a.tx + r.tx, net: a.net + r.net }), { rev: 0, food: 0, labor: 0, opsCost: 0, tx: 0, net: 0 });
      const fmtW = v => '¥' + (v / 10000).toFixed(1) + '万';

      // 1) Live KPIs
      $('#frLiveKpis').innerHTML = [
        ['门店今日实时营收', _fmt(liveTodayRev), '昨日 8 店实收 ' + _fmt(dayRevSum)],
        ['本月实时净利（全公司）', fmtW(curM.net), '净利率 ' + curM.rate + '%'],
        ['可用现金余额', _fmt(_cash), '贷款余额 ' + _fmt(_loan)],
        ['年度累计预估净利', fmtW(tot.net), '年营收 ' + fmtW(tot.rev)],
      ].map(k => '<div class="kpiS glass" style="padding:7px 10px"><div class="l">' + k[0] + '</div><div class="v" style="font-size:16px">' + k[1] + '</div><div class="d">' + k[2] + '</div></div>').join('');

      // 2) 本月成本结构
      const costItems = [
        ['食材采购（38%）', curM.food, '#FF9D5C'],
        ['人力与五险一金', curM.labor, '#53B7F5'],
        ['房租物业', curM.rent, '#F5C86B'],
        ['水电与平台营销', curM.util + curM.other, '#7BC98F'],
        ['税费预估', curM.tx, '#C3A6E0'],
      ];
      $('#frCostBox').innerHTML = '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:8px 12px"><div style="font-size:12px;font-weight:900;color:#FFD98A;margin-bottom:5px">本月成本结构（占本月营收 ' + fmtW(curM.rev) + ' 比例）</div>' +
        costItems.map(c => {
          const pct = curM.rev > 0 ? +(c[1] / curM.rev * 100).toFixed(1) : 0;
          return '<div class="staffBar" style="padding:2.5px 0"><span class="sn" style="width:120px">' + c[0] + '</span><span class="bar2"><i style="width:' + Math.min(100, pct * 2) + '%;background:' + c[2] + '"></i></span><span style="width:116px;text-align:right;color:#EAF2FB">' + fmtW(c[1]) + ' · ' + pct + '%</span></div>';
        }).join('') + '</div>';

      // 3) 现金流趋势图 + 区间统计（7/15/30/60/90天；估算段明确标注）
      if (typeof SIM !== 'undefined' && typeof SIM.getRangeStats === 'function') {
        const rs = SIM.getRangeStats(winDays);
        $('#frRangeMetrics').innerHTML = '<span>区间日均营收 <b style="color:#FFF3D6">' + _fmt(rs.avgRev) + '</b></span><span>区间日均净利 <b style="color:#7BC98F">' + _fmt(rs.avgProfit) + '</b></span><span>单日净利峰值 <b style="color:#FFD98A">' + _fmt(rs.peakProfit) + '（' + rs.peakLabel + '）</b></span>' + (rs.estDays ? '<span style="color:#F5C86B">其中 ' + rs.estDays + ' 天为估算（无当日结算记录）</span>' : '');
        const opt = {
          tooltip: { trigger: 'axis', formatter: ps => { const r0 = (ps && ps[0]) ? rs.series[ps[0].dataIndex] : null; let s = (r0 ? r0.label : '') + ((r0 && r0.estimated) ? '（估算 · 当日无结算记录）' : ''); (ps || []).forEach(p => { s += '<br/>' + p.marker + p.seriesName + '：' + _fmt(p.value); }); return s; } },
          legend: { textStyle: { color: '#A9BCD2', fontSize: 11 }, top: 0 },
          grid: { left: 52, right: 52, top: 28, bottom: 24 },
          xAxis: { type: 'category', data: rs.series.map(x => x.label), axisLabel: { color: '#8FA6BE', fontSize: 10 }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } } },
          yAxis: [
            { type: 'value', name: '现金', axisLabel: { color: '#8FA6BE', fontSize: 10, formatter: v => (v / 10000).toFixed(0) + '万' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
            { type: 'value', name: '日净利', axisLabel: { color: '#8FA6BE', fontSize: 10, formatter: v => (v / 10000).toFixed(1) + '万' }, splitLine: { show: false } }
          ],
          series: [
            { name: '可用现金', type: 'line', smooth: true, showSymbol: false, data: rs.series.map(x => x.cash), itemStyle: { color: '#F5C86B' }, areaStyle: { color: 'rgba(245,200,107,.14)' } },
            { name: '单日净利', type: 'bar', yAxisIndex: 1, data: rs.series.map(x => x.profit), itemStyle: { color: '#53B7F5', borderRadius: [3, 3, 0, 0] } }
          ]
        };
        if (typeof mountChart === 'function') {
          if (_frChart && !_frChart.isDisposed()) { _frChart.setOption(opt, true); }
          else { mountChart('#frCashChart', opt, c => { _frChart = c; }); }
        }
      }

      // 4) 月度 / 年度汇总表
      const quarters = [0, 1, 2, 3].map(qi => {
        const qs = months.slice(qi * 3, qi * 3 + 3);
        const qSum = qs.reduce((a, r) => ({ rev: a.rev + r.rev, food: a.food + r.food, labor: a.labor + r.labor, opsCost: a.opsCost + r.opsCost, tx: a.tx + r.tx, net: a.net + r.net }), { rev: 0, food: 0, labor: 0, opsCost: 0, tx: 0, net: 0 });
        return { label: curYm.y + '年 Q' + (qi + 1), ...qSum, rate: qSum.rev > 0 ? +(qSum.net / qSum.rev * 100).toFixed(1) : 0 };
      });
      const rowsHtml = mode === 'month'
        ? months.map(r => '<tr' + (r.isCur ? ' style="background:rgba(240,154,31,.12)"' : '') + '><td>' + curYm.y + '年' + r.m + '月' + (r.isCur ? ' <span class="pill mid">当期</span>' : '') + '</td><td class="r">' + fmtW(r.rev) + '</td><td class="r">' + fmtW(r.food) + '</td><td class="r">' + fmtW(r.labor) + '</td><td class="r">' + fmtW(r.opsCost) + '</td><td class="r">' + fmtW(r.tx) + '</td><td class="r" style="color:' + (r.net >= 0 ? '#7BC98F' : '#FF9D9D') + ';font-weight:800">' + fmtW(r.net) + '</td><td class="r">' + r.rate + '%</td></tr>').join('')
        : quarters.map(q => '<tr><td><b>' + q.label + '</b></td><td class="r">' + fmtW(q.rev) + '</td><td class="r">' + fmtW(q.food) + '</td><td class="r">' + fmtW(q.labor) + '</td><td class="r">' + fmtW(q.opsCost) + '</td><td class="r">' + fmtW(q.tx) + '</td><td class="r" style="color:' + (q.net >= 0 ? '#7BC98F' : '#FF9D9D') + ';font-weight:800">' + fmtW(q.net) + '</td><td class="r">' + q.rate + '%</td></tr>').join('');
      const totRate = tot.rev > 0 ? (tot.net / tot.rev * 100).toFixed(1) : '0.0';
      $('#frSummaryTbl').innerHTML = '<div class="cpNote" style="margin-bottom:4px">注：表中非当期月份为预估数据，当期月份为实时结算。</div><table class="pl"><tr><th>期间</th><th class="r">营业收入</th><th class="r">食材</th><th class="r">人力</th><th class="r">房租运营</th><th class="r">税费</th><th class="r">净利润</th><th class="r">净利率</th></tr>' + rowsHtml + '<tr class="tot"><td>年度合计</td><td class="r">' + fmtW(tot.rev) + '</td><td class="r">' + fmtW(tot.food) + '</td><td class="r">' + fmtW(tot.labor) + '</td><td class="r">' + fmtW(tot.opsCost) + '</td><td class="r">' + fmtW(tot.tx) + '</td><td class="r">' + fmtW(tot.net) + '</td><td class="r">' + totRate + '%</td></tr></table>';

      // 5) 单店实时损益表（可点击进单店详情）
      const stRows = stores.map(s => {
        const fl = (typeof SIM !== 'undefined' && SIM.flowState) ? SIM.flowState(s) : null;
        const liveR = fl ? (fl.todayRev || 0) : 0;
        const revShow = liveR > 0 ? liveR : (s.revenue || 0);
        const foodS = Math.round(revShow * 0.38);
        const rentS = Math.round((s.area || 180) * 120 / 30);
        const labS = Math.round((s.staff || 10) * 150);
        const profS = revShow - foodS - rentS - labS;
        const rateS = revShow > 0 ? +(profS / revShow * 100).toFixed(1) : 0;
        return '<tr data-fr-sid="' + s.id + '" style="cursor:pointer"><td><b>' + s.name + '</b> <span style="font-size:10.5px;color:var(--mut)">' + (s.status || '营业中') + '</span></td><td class="r" style="color:#FFE9AD">' + _fmt(revShow) + '</td><td class="r">' + _fmt(foodS) + '</td><td class="r">' + _fmt(rentS + labS) + '</td><td class="r" style="color:' + (profS >= 0 ? '#7BC98F' : '#FF9D9D') + ';font-weight:800">' + _fmt(profS) + '</td><td class="r">' + rateS + '%</td><td class="r"><button class="actBtn" style="padding:2px 7px;font-size:11px">详情</button></td></tr>';
      }).join('');
      $('#frStoreTbl').innerHTML = '<table class="pl"><tr><th>门店</th><th class="r">实时/今日营收</th><th class="r">食材(38%)</th><th class="r">房租+人工</th><th class="r">实时净利</th><th class="r">净利率</th><th></th></tr>' + stRows + '</table>';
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
  if (mod.sp === 'ceohub') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（CEO 经营指挥中枢）。全局量全部 typeof 守卫，
    // 沙箱里缺失时用 fallback，不抛错；不动总部总览 secHQ。
    const _fmtC = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const _fdC = (typeof fmtDate === 'function') ? fmtDate : function (d0) { return '第' + d0 + ' 天'; };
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
      flags.push({ lv: rt.status === '逾期' ? '高' : '中', tx: rt.period + ' ' + rt.title + '（' + rt.status + ' · ' + _fmtC(rt.taxDue) + '）', dept: '财务管理中心', act: () => { curDept = deptById('fin'); if (typeof renderSection === 'function') renderSection('hq', '总部总览'); } });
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
          tasks.slice(0, 3).map((t, ti) => '<div class="kvR"><span>' + t.name + '（' + t.dept + '）</span><span><b>' + t.pr + '%</b> <button class="actBtn" data-ceo-tk="' + ti + '" style="padding:1px 6px;font-size:10.5px;margin-left:4px">催办</button></span></div>').join('') +
        '</div>' +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1.1fr 1fr;gap:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">14 大中心执行力透视（点击进入）</b>' +
          '<table class="pl" style="margin-top:4px"><tr><th>中心 · 负责人</th><th class="r">效率</th><th class="r">在岗/编</th><th class="r">预算</th><th class="r">待批</th></tr>' +
          deptRows.map(r => '<tr data-ceo-dp="' + r.dp.id + '" style="cursor:pointer"><td>' + r.dp.name + ' · <span style="color:var(--mut)">' + _lead(r.dp) + '</span></td><td class="r" style="color:' + (r.eff >= 90 ? '#7BC98F' : r.eff < 80 ? '#FF9D9D' : '#FFD98A') + '"><b>' + r.eff + '</b></td><td class="r">' + r.onJob + '/' + r.dp.hc + '</td><td class="r">' + r.dp.used + '%</td><td class="r">' + (r.apCnt || '—') + '</td></tr>').join('') +
        '</table></div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">高管经营简报与近期大事</b>' +
          (feeds.length ? feeds.map(f => '<div style="font-size:11.5px;color:var(--mut);padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.07);line-height:1.5">' + f + '</div>').join('') : '<div class="cpNote" style="margin-top:4px">暂无新动态。</div>') +
        '</div>' +
      '</div>';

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
    el.querySelectorAll('[data-ceo-ex]').forEach(b => b.addEventListener('click', () => { if (typeof execAppr === 'function') execAppr(+b.dataset.ceoEx); renderMod(el, d, mod); }));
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
      if (tk) { tk.pr = Math.min(100, (tk.pr || 0) + 25); if (typeof toastMsg === 'function') toastMsg('已催办「' + tk.name + '」，当前进度 ' + tk.pr + '%'); renderMod(el, d, mod); }
    }));
    el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => {
      const target = deptById(tr.dataset.ceoDp);
      if (target) { curDept = target; if (typeof renderSection === 'function') renderSection('hq', '总部总览'); }
    }));
    return;
  }
  if (mod.sp === 'expops') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（选址评估与工程督办）。全局量 typeof 守卫。
    const sites = (typeof BIZ !== 'undefined' && BIZ.sites) ? BIZ.sites : [];
    const activePlan = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.find(p => p.status === 'active') : null;
    el.innerHTML = '<h4>选址评估与工程督办</h4>' +
      (activePlan ? '<div class="kvR"><span>当前筹建：' + activePlan.city + ' ' + activePlan.count + ' 家（' + (activePlan.stages[activePlan.cur] ? activePlan.stages[activePlan.cur].name : '') + '）</span><button class="actBtn" id="expGoPipe">进入开店管线 →</button></div>' : '<div class="cpNote">当前暂无进行中的新店筹建批次，可在下面选址立项或进入开店管线发起。</div>') +
      '<table class="pl" style="margin-top:8px"><tr><th>候选铺位</th><th>商圈</th><th class="r">月租</th><th class="r">评分</th><th></th></tr>' +
      sites.map((s, i) => '<tr><td>' + s[0] + '</td><td>' + s[1] + '</td><td class="r">' + s[3] + '</td><td class="r"><b>' + s[6] + '</b></td><td class="r" id="expSt' + i + '"><button class="actBtn" data-exp-site="' + i + '">立项签约</button></td></tr>').join('') + '</table><div id="expMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    const gp = (typeof $ === 'function') ? $('#expGoPipe') : null;
    if (gp) gp.addEventListener('click', () => { if (typeof closeSheet === 'function') closeSheet(); if (typeof openSheet === 'function') openSheet('develop', '城市发展'); if (typeof renderSection === 'function') renderSection('develop', '开店管线'); });
    el.querySelectorAll('[data-exp-site]').forEach(b => b.addEventListener('click', () => {
      const s = sites[+b.dataset.expSite];
      if (typeof newAppr === 'function') newAppr('门店选址', '拓展建设中心', '刘志强', 116000, '选址立项：' + s[0], s[1] + ' · 面积 ' + s[2] + ' · 月租 ' + s[3]);
      const stEl = (typeof $ === 'function') ? $('#expSt' + b.dataset.expSite) : null; if (stEl) stEl.innerHTML = '<span class="pill">已报批</span>';
      const mEl = (typeof $ === 'function') ? $('#expMsg') : null; if (mEl) mEl.textContent = '✔ 已为「' + s[0] + '」提交选址立项审批。';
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
      '</div><div id="lawMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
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
      '<div id="audMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    el.querySelectorAll('[data-aud]').forEach(b => b.addEventListener('click', () => {
      const it = items[+b.dataset.aud];
      if (it && typeof XTASK !== 'undefined') XTASK.unshift({ name: '审计核查：' + it.target, dept: '审计风控中心', owner: '郑丽娟', due: (typeof gDay !== 'undefined' ? gDay : 0) + 3, pr: 0 });
      const stEl = (typeof $ === 'function') ? $('#audSt' + b.dataset.aud) : null; if (stEl) stEl.innerHTML = '<span class="pill">已立案</span>';
      const mEl = (typeof $ === 'function') ? $('#audMsg') : null; if (mEl && it) mEl.textContent = '✔ 已对「' + it.target + '」下发专项审计整改督办。';
    }));
    return;
  }
  if (mod.sp === 'diag') {
    el.innerHTML = '<h4>🩺 门店经营诊断系统（自动巡检 · 每日 06:00 全量扫描）</h4>' + [['行无疆·北京1店', '营业额下滑', '近 7 天营收 -23% · 评分 3.6', '高'], ['行无疆·杭州1店', '原料损耗异常', '肉类损耗率 11.2%（标准 ≤7%）', '高'], ['行无疆·广州1店', '人工成本过高', '人工占比 31%（红线 28%）', '中'], ['行无疆·上海1店', '出餐效率下降', '平均出餐 16 分钟（标准 12）', '中']].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span><span class="pill ' + (r[2] && r[3] === '高' ? 'warn' : 'mid') + '">' + r[1] + ' · ' + r[3] + '优先级</span><span style="margin-left:auto" id="dgSt' + i + '"><button class="actBtn" data-dg="' + i + '">派单整改</button></span></div><div class="rc">' + r[2] + '</div></div>').join('');
    el.querySelectorAll('[data-dg]').forEach(b => b.addEventListener('click', () => { $('#dgSt' + b.dataset.dg).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已派单 · 督导 48h 内复查</span>'; }));
    return;
  }
  if (mod.sp === 'fraud') {
    el.innerHTML = '<h4>🚨 采购舞弊监控（价格/重复/关联交易）</h4>' + [['价格异常', '大旺冻品冻品虾仁采购价较市场价高 18%，近 3 月累计多付约 ¥21,400', '高'], ['重复采购', 'PO-0831 与 PO-0836 同品类同数量间隔 2 天，疑似重复下单', '中'], ['关联交易疑似', '供应商「粤香调味」注册地址与采购员亲属公司相同，已移交审计风控中心', '高']].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span><span class="pill ' + (r[2] === '高' ? 'warn' : 'mid') + '">' + r[2] + '风险</span><span style="margin-left:auto" id="frSt' + i + '"><button class="actBtn red" data-fr="' + i + '">立案调查</button></span></div><div class="rc">' + r[1] + '</div></div>').join('');
    el.querySelectorAll('[data-fr]').forEach(b => b.addEventListener('click', () => { $('#frSt' + b.dataset.fr).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已立案 · 审计风控中心接手</span>'; }));
    return;
  }
  if (mod.sp === 'abtest') {
    el.innerHTML = '<h4>🧪 营销实验：午市促销方案对照（华南 vs 华东 · 14 天）</h4>' +
      '<div style="font-size:12.5px;font-weight:700;color:var(--mut);margin:6px 0">A 方案 · 满 60 减 15（华南 32 店）</div><div class="bar2"><i style="width:62%"></i></div><div style="font-size:12px;color:#EAF2FB;font-weight:700;margin-top:4px">营业额 +9.4% · <b style="color:#7BC98F">增量利润 +¥18.6 万</b> · 毛利率 -1.2pt</div>' +
      '<div style="font-size:12.5px;font-weight:700;color:var(--mut);margin:12px 0 6px">B 方案 · 全场 8.8 折（华东 21 店）</div><div class="bar2 blue"><i style="width:48%"></i></div><div style="font-size:12px;color:#EAF2FB;font-weight:700;margin-top:4px">营业额 +13.1% · <b style="color:#FF9D9D">增量利润 +¥9.2 万</b> · 毛利率 -3.8pt</div>' +
      '<div style="font-size:12.5px;color:#F5C86B;font-weight:800;margin-top:12px">结论：B 方案营业额更高但利润增量只有 A 的一半 → 全国推广 A 方案（满减），B 方案停止扩围。</div>';
    return;
  }
  if (mod.sp === 'forecast') {
    el.innerHTML = '<h4>🔮 人力资源预测系统</h4><div style="display:flex;gap:10px;align-items:center;font-size:13px;font-weight:700;color:var(--mut)">计划新开门店 <input id="fcN" type="number" value="20" min="1" max="200" style="width:76px;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#fff;padding:6px 8px;font:inherit"> 家</div><div id="fcOut" style="margin-top:10px"></div>';
    const calc = () => { const n = Math.max(1, +$('#fcN').value || 0); const rows = [['店长', n, '1 人/店'], ['区域经理', Math.ceil(n / 8), '1 人 / 8 店'], ['厨师长', n, '1 人/店'], ['厨师', n * 3, '3 人/店'], ['服务员', n * 7, '7 人/店'], ['收银', n, '1 人/店'], ['储备培训周期', '约 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月', '分批入职']]; $('#fcOut').innerHTML = rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><span>' + r[2] + '</span><b>' + (typeof r[1] === 'number' ? r[1] + ' 人' : r[1]) + '</b></div>').join('') + '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:8px">当前储备：店长 9 人（缺口 ' + Math.max(0, n - 9) + '）· 建议提前 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月启动招聘与培训。</div>'; };
    $('#fcN').addEventListener('input', calc); calc();
    return;
  }
  if (mod.sp === 'monitor') {
    el.innerHTML = '<h4>🖥 7×24 运行监控</h4>' + [['核心业务系统（收银/点单）', '正常 · 可用性 99.95%', ''], ['门店网络（68 店）', '全部在线', ''], ['数据库与备份', '正常 · 今日备份完成', ''], ['云资源（23 台）', '利用率 61%', ''], ['安全监控', '本月拦截异常登录 14 次', 'mid'], ['故障工单', '行无疆·天河城店打印机离线 · 已派单', 'mid']].map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] ? ' style="color:#F5C86B"' : ' style="color:#7BC98F"') + '>' + r[1] + '</b></div>').join('');
    return;
  }
  if (mod.sp === 'veto') {
    el.innerHTML = '<h4>⛔ 独立否决权 · 重大食品安全隐患</h4><div class="revCard" style="margin:8px 0;border-color:rgba(255,107,107,.5)"><div class="rh"><span>行无疆·北京1店 · 后厨卫生评分 58 分（红线 70）</span><span class="pill warn">重大隐患</span></div><div class="rc">巡检发现：生熟混放、留样缺失 2 天、冷藏温度超标 3 次。质量安全中心可不经运营审批，直接触发停业整顿。</div><div style="margin-top:9px" id="vtZone"><button class="actBtn red" id="vtBtn">触发停业整顿</button></div></div><div style="font-size:12px;color:var(--mut);font-weight:700">本年度已行使否决权 1 次（行无疆·白云店冷库故障停业 1 天），复查通过后恢复营业。</div>';
    $('#vtBtn').addEventListener('click', () => { $('#vtZone').innerHTML = '<span style="color:#FF9D9D;font-weight:900;font-size:13px">⛔ 已停业整顿 · 整改通知已下发店长与区域经理，复查合格后恢复营业（预计 2 天）</span>'; });
    return;
  }
  if (mod.sp === 'sim') {
    el.innerHTML = '<h4>🔭 经营情景模拟（拖动参数 → 推演 1 / 3 / 5 年）</h4>' +
      [['年新开门店', 'simOpen', 24, 4, 60, ' 家'], ['租金年涨幅', 'simRent', 4, 0, 10, '%'], ['人工年涨幅', 'simLabor', 6, 0, 12, '%'], ['原料年涨幅', 'simMat', 3, -5, 15, '%']].map(r => '<div style="display:flex;gap:12px;align-items:center;margin-top:10px;font-size:12.5px;font-weight:700;color:var(--mut)"><span style="width:96px">' + r[0] + '</span><input type="range" id="' + r[1] + '" min="' + r[3] + '" max="' + r[4] + '" value="' + r[2] + '" style="flex:1;accent-color:#E8890C"><b style="color:#fff;width:56px;text-align:right" id="' + r[1] + 'V">' + r[2] + r[5] + '</b></div>').join('') +
      '<div id="simOut" style="margin-top:14px"></div>';
    const calc = () => {
      const o = +$('#simOpen').value, rent = +$('#simRent').value / 100, lab = +$('#simLabor').value / 100, mat = +$('#simMat').value / 100;
      ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach((id, i) => { $('#' + id + 'V').textContent = $('#' + id).value + [' 家', '%', '%', '%'][i]; });
      const yrs = [1, 3, 5].map(y => { const stores = 68 + o * y; const revPer = 286.4 * 12 / 68 * Math.pow(1 - rent * .35 - lab * .3 - mat * .3, y); const profit = stores * revPer * .098 * Math.pow(1 - (rent + lab + mat) * .12, y); return [y, stores, Math.round(profit)]; });
      $('#simOut').innerHTML = yrs.map(r => '<div class="kvR"><span>' + r[0] + ' 年后 · 门店 ' + r[1] + ' 家</span><span style="flex:1;margin:0 14px"><span class="bar2" style="display:block"><i style="width:' + Math.min(100, r[2] / 30) + '%"></i></span></span><b>年利润 ¥' + r[2].toLocaleString() + ' 万</b></div>').join('') + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">按当前趋势推算的结果，仅供参考。</div>';
    };
    ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach(id => $('#' + id).addEventListener('input', calc)); calc();
    return;
  }
  if (mod.sp === 'tickets') {
    el.innerHTML = '<h4>🎧 客诉工单队列（今日）</h4>' + [['#CS-2214 · 行无疆·天河城店', '外卖洒漏 · 已致歉并补发', '普通', true], ['#CS-2211 · 行无疆·北京1店', '出餐等待 40 分钟 · 要求赔偿', '重大', false], ['#CS-2209 · 行无疆·广州2店', '会员积分未到账', '普通', false], ['#CS-2205 · 行无疆·白云店', '建议增加儿童餐椅', '建议', true]].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span>' + (r[2] === '重大' ? '<span class="pill warn">重大客诉</span>' : '<span class="pill">' + r[2] + '</span>') + '<span style="margin-left:auto" id="tkSt' + i + '">' + (r[3] ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已闭环</span>' : '<button class="actBtn" data-tk="' + i + '">处理闭环</button>') + '</span></div><div class="rc">' + r[1] + '</div></div>').join('');
    el.querySelectorAll('[data-tk]').forEach(b => b.addEventListener('click', () => { $('#tkSt' + b.dataset.tk).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已闭环 · 满意度回访已安排</span>'; }));
    return;
  }
  el.innerHTML = '<h4>' + mod.t + '</h4>';
}
