/* ================= 总部管理 · 企业级组织运营系统 ================= */
const DEPTS = [
  { id: 'ceo', icon: '👑', name: 'CEO 办公室', lead: '林静姝 · 董事会秘书', hc: 8, budget: 42, used: 46, eff: 96,
    kpis: [['待批事项', '6 件'], ['年度战略目标', '达成 78%'], ['董事会决议', '12 项'], ['重点督办', '4 项']],
    mods: [{ t: '战略目标追踪', rows: [['全国门店 100 家', '68 家 · 68%', 'mid'], ['年营收 ¥3 亿', '¥1.93 亿 · 64%', 'mid'], ['新一线城市全覆盖', '11 / 15 城', ''], ['数字化覆盖率', '92%', '']] }, { t: '决议与督办', rows: [['新总部大楼购置', '法务审核中', 'mid'], ['华东大区组织调整', '已通过 · 执行中', ''], ['年度预算 V2 修订', '待董事会表决', 'mid']] }],
    appr: [['华东大区 Q3 预算追加 ¥120 万', '财务管理中心'], ['新总部大楼购置合同终稿', '法务合规中心']],
    proj: [['集团五年战略规划', 62], ['组织架构升级（13 中心）', 85]] },
  { id: 'ops', icon: '🎯', name: '运营管理中心', lead: '王建国 · 运营副总裁', hc: 46, budget: 182, used: 64, eff: 92,
    kpis: [['直营门店', '68 家'], ['门店平均健康度', '88.6 分'], ['本月巡店完成', '61 / 68 家'], ['异常门店', '3 家']],
    mods: [{ t: '门店经营诊断系统', sp: 'diag' }, { t: '区域运营', rows: [['华南大区（广州/深圳）', '32 家 · 健康度 90.1', ''], ['华东大区（上海/杭州）', '21 家 · 健康度 87.4', ''], ['华北大区（北京）', '15 家 · 健康度 86.9', ''], ['区域经理绩效（月）', '华南 A · 华东 B+ · 华北 B', '']] }, { t: '营业标准与评级', rows: [['门店评级 S 级', '9 家', ''], ['门店评级 A 级', '31 家', ''], ['门店评级 C 级（整改中）', '3 家', 'warn'], ['出餐标准时长', '≤ 12 分钟 · 达标率 94%', '']] }],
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
    mods: [{ t: '三级财务核算', rows: [['总部口径', '费用率 11.2% · 预算内', ''], ['区域口径（华南）', '利润率 11.4%', ''], ['区域口径（华东）', '利润率 9.6%', ''], ['门店口径', '单店盈亏全覆盖 · 可追溯至交易', '']] }, { t: '三大报表与资金', rows: [['利润表（本月）', '净利润 ¥28.1 万', ''], ['资产负债表', '资产负债率 38%', ''], ['现金流量表', '经营净流入 +¥31.4 万', ''], ['银行贷款', '经营贷 ¥180 万 · 利率 3.85%', 'mid']] }, { t: '税务筹划与申报', sp: 'tax' }, { t: '薪酬与五险一金核发', sp: 'payroll' }],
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
    mods: [{ t: '选址与商圈（与城市地图联动）', rows: [['行无疆·科学城·万达广场店', '评分 91 · 已立项', ''], ['行无疆·番禺·大学城北亭店', '评分 86 · 待立项会', 'mid'], ['候选地址库', '86 个 · 本周新增 5', ''], ['租赁合同到期', '2 家门店 2026 年到期', 'warn']] }, { t: '工程建设', rows: [['行无疆·杭州湖滨店装修', '82% · 预计 6 天完工', ''], ['行无疆·成都太古里店', '图纸审核中', 'mid'], ['工程质量验收', '本月 2 家通过', ''], ['装修费用审核', '平均节约 6.3%', '']] }],
    appr: [['行无疆·科学城店租赁合同签署', '法务合规中心'], ['行无疆·杭州店装修尾款 ¥96,000', '工程部']],
    proj: [['2027 拓展规划（+40 店）', 47], ['门店翻新标准 V2', 63]] },
  { id: 'qa', icon: '🛡', name: '质量安全中心', lead: '周敏 · 品控总监', hc: 10, budget: 58, used: 55, eff: 93,
    kpis: [['门店质量均分', '91.2 分'], ['本月巡检', '64 / 68 家'], ['食品安全事件', '0 起'], ['整改关闭率', '96%']],
    mods: [{ t: '独立否决权 · 重大隐患处置', sp: 'veto' }, { t: '质量巡检与追溯', rows: [['食品留样合规率', '99.2%', ''], ['冷藏温度监控', '68 店在线 · 异常 1 次已处理', ''], ['批次追溯覆盖', '100%（供应商→门店）', ''], ['员工健康证', '3 人待续期', 'warn']] }, { t: '投诉与抽检', rows: [['食品投诉（本月）', '5 起 · 已闭环 4', 'mid'], ['产品质量抽检', '合格率 98.6%', '']] }],
    appr: [['行无疆·北京1店整改复查结论', '巡检组'], ['新供应商准入品控意见', '供应链中心']],
    proj: [['食安追溯二期', 72], ['明厨亮灶全覆盖', 55]] },
  { id: 'law', icon: '⚖️', name: '法务合规中心', lead: '吴律师 · 法务总监', hc: 6, budget: 48, used: 43, eff: 94,
    kpis: [['合同在管', '312 份'], ['证照有效', '全部有效'], ['诉讼仲裁', '2 起进行中'], ['到期提醒', '5 份 / 30 天']],
    mods: [{ t: '合同与证照', rows: [['食品经营许可证', '68 店全部有效', ''], ['租赁合同到期（30 天内）', '行无疆·天河城店等 2 份', 'warn'], ['商标续展', '「行无疆」商标 2027 年到期', 'mid'], ['供应商合同审核', '本月 9 份', '']] }, { t: '法律事务', rows: [['劳动争议', '1 起调解中', 'mid'], ['诉讼仲裁', '租赁纠纷 1 · 商标异议 1', 'mid'], ['监管政策跟踪', '新《食品安全法》细则解读中', '']] }],
    appr: [['行无疆·科学城店租赁合同终稿', '拓展建设中心'], ['外包保洁服务协议', '行政部']],
    proj: [['合同电子化归档', 69], ['合规培训全员覆盖', 51]] },
  { id: 'aud', icon: '🔍', name: '审计风控中心', lead: '郑丽娟 · 审计总监（独立汇报董事会）', hc: 7, budget: 52, used: 39, eff: 95,
    kpis: [['在审项目', '5 个'], ['审计问题整改率', '89%'], ['资金异常监控', '实时'], ['举报渠道', '畅通 · 本月 2 件']],
    mods: [{ t: '专项审计', rows: [['采购专项审计', '进行中 · 抽查 26 家供应商', 'mid'], ['门店经营审计', '华南区已完成 · 问题 7 项', ''], ['库存盘点审计', '差异率 0.8%', ''], ['工程项目审计', '行无疆·杭州店结算审计待启动', 'mid']] }, { t: '风险监控', rows: [['资金异常', '1 笔大额夜间转账待核实', 'warn'], ['供应商关联风险', '1 家疑似关联交易', 'warn'], ['权限使用审计', '超权限操作 0 次', ''], ['舞弊举报处理', '2 件 · 已立案 1', 'mid']] }],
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
  if (!mod.sp) { el.innerHTML = '<h4>' + mod.t + '</h4>' + mod.rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] === 'warn' ? ' style="color:#FF9D9D"' : r[2] === 'mid' ? ' style="color:#F5C86B"' : '') + '>' + r[1] + '</b></div>').join(''); return; }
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
