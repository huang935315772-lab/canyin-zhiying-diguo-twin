#!/usr/bin/env python3
"""把总部配送管理中心（第 ④ 步）拼进原型 twin.html（只改原型，不动 twin-repo/游戏仓库）。
用法：python3 splice-delivery-center.py
规则：全部编辑在内存里做完、断言计数后一次写盘；中途失败不写盘。
同步校验：源自 sandbox 的片段（DEPTS 条目、DEPT_* 常量、appr.js、delivery.js、
cross.js）必须与 sandbox 源码逐字一致；twin.html 里已有的旧片段必须恰好出现指定次数。
前置：sandbox/delivery-center.js 与 tests/unit/delivery-center.test.js 已就绪，
  delivery.js（第 ② 步）与 delivery-ui.js 已拼入；delivery-map.js（第 ③ 步）
  未拼入——中心“实时配送地图”模块用 typeof DeliveryMap 守卫 + 实时列表兜底，
  地图工人拼入后自动接上图层，不用改本文件。
拼完必做：cd sandbox && ./test-all.sh && node tests/e2e/delivery-center.mjs
"""
import io

PROTO = '/home/hatch/workspace/game-dev/ui-framework/prototype/twin.html'
SANDBOX = '/home/hatch/workspace/game-dev/sandbox'


def read(p):
    with io.open(p, encoding='utf-8') as f:
        return f.read()


def must_replace_once(s, old, new, label):
    n = s.count(old)
    assert n == 1, f'{label}: 期望 1 处，实际 {n} 处'
    return s.replace(old, new, 1)


def must_contain(src, text, label):
    assert text in src, f'{label}: sandbox 源码里找不到该片段（漂移了？）'


html = read(PROTO)
hq_src = read(f'{SANDBOX}/hq.js')
wb_src = read(f'{SANDBOX}/wb.js')
appr_src = read(f'{SANDBOX}/appr.js')
deliv_src = read(f'{SANDBOX}/delivery.js')
cross_src = read(f'{SANDBOX}/cross.js')
talent_src = read(f'{SANDBOX}/talent.js')
center_src = read(f'{SANDBOX}/delivery-center.js')
orig_len = len(html)

assert 'dlvCenterHome' not in html, '已拼过配送中心？先检查'
assert "'dlv'" not in html, 'twin.html 里已有 dlv（拼过了？先检查）'
assert 'delivZoneRequest' not in html, '已拼过 delivery-center.js？先检查'

# ---------- 0. sandbox 侧新片段必须存在（单源头） ----------
DLV_ENTRY = """  { id: 'dlv', icon: '🚚', name: '配送管理中心', lead: '周建军 · 配送总监', hc: 16, budget: 96, used: 58, eff: 89,
    kpis: [['今日配送', '—'], ['准时率', '—'], ['在途订单', '—'], ['复购率', '—']],
    mods: [{ t: '实时配送地图', sp: 'dlvmap' }, { t: '订单调度', sp: 'dlvorders' }, { t: '运力管理', sp: 'dlvcapacity' }, { t: '配送区域', sp: 'dlvzones' }, { t: '配送时效', sp: 'dlvtimeliness' }, { t: '配送费用', sp: 'dlvfees' }, { t: '配送质量', sp: 'dlvquality' }, { t: '服务商管理', sp: 'dlvproviders' }, { t: '数据分析', sp: 'dlvanalysis' }],
    appr: [['顺丰同城季度账单核对', '财务部'], ['行无疆·天河城店配送范围扩大申请', '门店']],
    proj: [['骑手排班优化', 42], ['配送范围全市覆盖', 63]] },
"""
must_contain(hq_src, DLV_ENTRY, 'hq.js DEPTS dlv 条目')
DLV_POS = "  dlv: [['配送总监', 1, 1, '¥20–28k'], ['调度主管', 2, 2, '¥12–16k'], ['调度员', 4, 4, '¥8–11k'], ['骑手队长', 3, 3, '¥9–12k'], ['服务商经理', 2, 1, '¥12–16k'], ['配送数据分析师', 2, 2, '¥11–15k'], ['客服协调专员', 2, 2, '¥7–10k']],\n"
must_contain(wb_src, DLV_POS, 'wb.js DEPT_POS dlv')
DLV_ASSETS = "  dlv: [['调度终端', '6 台', '良好'], ['骑手保温箱', '42 个', '在用'], ['配送范围图', '68 店', '在用']],\n"
must_contain(wb_src, DLV_ASSETS, 'wb.js DEPT_ASSETS dlv')
DLV_SKILLS = "  dlv: ['配送调度', '运力管理', '时效管控', '服务商管理'],\n"
must_contain(talent_src, DLV_SKILLS, 'talent.js DEPT_SKILLS dlv')
APPR_TYPE_NEW = "  { type: '配送区域调整', dept: '配送管理中心', exec: '调整生效', money: false },\n"
must_contain(appr_src, APPR_TYPE_NEW, 'appr.js APPR_TYPES 配送区域调整')
ZONE_HOOK = "  if (a.zoneChange && typeof delivApplyZoneChange === 'function') delivApplyZoneChange(a); // 配送区域调整：批准并执行后才改范围\n"
must_contain(appr_src, ZONE_HOOK, 'appr.js execAppr zoneChange')
TYPEBYDLV = "str: '重大投资', cs: '预算申请', dlv: '配送区域调整' };"
must_contain(appr_src, TYPEBYDLV, 'appr.js typeByDept dlv')
LEDGER_P1 = "st.ledger.push({ id: o.id, day: delivNow().day, storeId: o.storeId, type: o.type, provider: o.provider || null, amount: o.amount, fee: o.fee,"
must_contain(deliv_src, LEDGER_P1, 'delivery.js 取消台账 provider')
LEDGER_P2 = "st.ledger.push({ id: order.id, day: delivNow().day, storeId: order.storeId, type: order.type, provider: order.provider || null, amount: order.amount, fee: order.fee,"
must_contain(deliv_src, LEDGER_P2, 'delivery.js 签收台账 provider')
RESTORE_NEW = "  (st.riders || []).forEach(function (r) { r.status = (r.shift === '休息') ? 'off' : 'idle'; r.load = 0; r.orders = []; });"
must_contain(deliv_src, RESTORE_NEW, 'delivery.js delivRestore 休息班次')
COMPLAINT_LABEL = "  complaint: '顾客投诉',\n"
must_contain(deliv_src, COMPLAINT_LABEL, 'delivery.js 异常标签 complaint')
CROSS_NEW = "['已提交部门', '9 / 14']"
must_contain(cross_src, CROSS_NEW, 'cross.js 已提交部门 9 / 14')

# ---------- 1. DEPTS：第 14 个部门（总部总览表遍历 DEPTS，自动出现） ----------
html = must_replace_once(html,
    "    proj: [['智能客服系统', 38], ['满意度调研体系', 70]] },\n];",
    "    proj: [['智能客服系统', 38], ['满意度调研体系', 70]] },\n" + DLV_ENTRY + "];",
    'DEPTS dlv 条目')

# ---------- 2. “13 大中心”→“14 大中心”（页眉与总部总览计数，两处） ----------
assert html.count('13 大中心') == 2, f"13 大中心期望 2 处，实际 {html.count('13 大中心')} 处"
html = html.replace('13 大中心', '14 大中心')

# ---------- 3. DICON：dlv 用卡车图标 ----------
html = must_replace_once(html, "cs: 'headset' }", "cs: 'headset', dlv: 'truck' }", 'DICON dlv')

# ---------- 4. DEPT_VP / DEPT_POS / DEPT_AVG_SAL / DEPT_ASSETS / DEPT_MISSION ----------
html = must_replace_once(html,
    "const DEPT_VP = { ceo: '陈晓', ops: '李秀英', scm: '王磊', mkt: '赵思远', fin: '刘芳', hr: '张慧', it: '吴磊', exp: '郑强', qa: '孙丽', law: '周文', aud: '何静', str: '高翔', cs: '马丽' };",
    "const DEPT_VP = { ceo: '陈晓', ops: '李秀英', scm: '王磊', mkt: '赵思远', fin: '刘芳', hr: '张慧', it: '吴磊', exp: '郑强', qa: '孙丽', law: '周文', aud: '何静', str: '高翔', cs: '马丽', dlv: '陈晓峰' };",
    'DEPT_VP dlv')
html = must_replace_once(html,
    "  cs: [['客服总监', 1, 1, '¥16–22k'], ['客服主管', 3, 3, '¥9–12k'], ['客服专员', 10, 9, '¥6–8k'], ['客诉处理专员', 3, 3, '¥7–9k'], ['质检专员', 1, 1, '¥8–10k']],\n};",
    "  cs: [['客服总监', 1, 1, '¥16–22k'], ['客服主管', 3, 3, '¥9–12k'], ['客服专员', 10, 9, '¥6–8k'], ['客诉处理专员', 3, 3, '¥7–9k'], ['质检专员', 1, 1, '¥8–10k']],\n" + DLV_POS + "};",
    'DEPT_POS dlv')
html = must_replace_once(html,
    "const DEPT_AVG_SAL = { ceo: 15000, ops: 8500, scm: 8200, mkt: 9000, fin: 9500, hr: 8000, it: 12000, exp: 10000, qa: 8500, law: 11000, aud: 10000, str: 11000, cs: 6500 };",
    "const DEPT_AVG_SAL = { ceo: 15000, ops: 8500, scm: 8200, mkt: 9000, fin: 9500, hr: 8000, it: 12000, exp: 10000, qa: 8500, law: 11000, aud: 10000, str: 11000, cs: 6500, dlv: 8800 };",
    'DEPT_AVG_SAL dlv')
html = must_replace_once(html,
    "  cs: [['客服坐席', '18 席', '良好'], ['智能客服系统', '1 套', '建设中']],\n};",
    "  cs: [['客服坐席', '18 席', '良好'], ['智能客服系统', '1 套', '建设中']],\n" + DLV_ASSETS + "};",
    'DEPT_ASSETS dlv')
html = must_replace_once(html,
    "cs: '让每一次投诉都变成一次挽回。' };",
    "cs: '让每一次投诉都变成一次挽回。', dlv: '让每一单都准时、完好地送到顾客手里。' };",
    'DEPT_MISSION dlv')

# ---------- 5. DEPT_SKILLS：新部门不补会让 seedTalent 抛错 ----------
html = must_replace_once(html,
    "  cs: ['客户服务', '投诉处理', '会员运营', '舆情管理'],\n};",
    "  cs: ['客户服务', '投诉处理', '会员运营', '舆情管理'],\n" + DLV_SKILLS + "};",
    'DEPT_SKILLS dlv')

# ---------- 6. deptWorkbench：配送中心页眉指标读真实配送数据 ----------
html = must_replace_once(html,
    "function deptWorkbench(B, d, navIx) {\n  if (typeof navIx === 'number') wbNav = navIx; else wbNav = 0;\n  wbMod = 0;\n  const x = deptX(d);",
    "function deptWorkbench(B, d, navIx) {\n  if (typeof navIx === 'number') wbNav = navIx; else wbNav = 0;\n  wbMod = 0;\n  const x = deptX(d);\n  if (d.id === 'dlv' && typeof dlvKpis === 'function') { try { d.kpis = dlvKpis(); } catch (e) {} } // 配送中心页眉指标读真实配送数据",
    'deptWorkbench dlvKpis')

# ---------- 7. wbHome：配送中心走自己的 9 模块工作台 ----------
html = must_replace_once(html,
    "function wbHome(el, B, d) {\n  const mod = d.mods[wbMod] || d.mods[0];",
    "function wbHome(el, B, d) {\n  if (d.id === 'dlv' && typeof dlvCenterHome === 'function') return dlvCenterHome(el, B, d);\n  const mod = d.mods[wbMod] || d.mods[0];",
    'wbHome dlv 拦截')

# ---------- 8. storeDetail：单店详情底部挂门店配送工作台 ----------
html = must_replace_once(html,
    "  const c = echarts.init($('#chStore')); c.setOption({ tooltip: { trigger: 'axis' }, grid: { left: 46, right: 12, top: 18, bottom: 22 }, xAxis: { type: 'category', data: days, ...AXD }, yAxis: { type: 'value', ...AXD }, series: [{ type: 'bar', data: sdata, itemStyle: { color: '#E8890C', borderRadius: [4, 4, 0, 0] } }] });\n  sheetCharts = [c];",
    "  const c = echarts.init($('#chStore')); c.setOption({ tooltip: { trigger: 'axis' }, grid: { left: 46, right: 12, top: 18, bottom: 22 }, xAxis: { type: 'category', data: days, ...AXD }, yAxis: { type: 'value', ...AXD }, series: [{ type: 'bar', data: sdata, itemStyle: { color: '#E8890C', borderRadius: [4, 4, 0, 0] } }] });\n  sheetCharts = [c];\n  /* 本店配送工作台（sandbox/delivery-center.js）：订单、骑手、出餐延迟、投诉、成本、范围申请 */\n  B.insertAdjacentHTML('beforeend', '<div id=\"sdDeliv\" style=\"margin-top:12px\"></div>');\n  if (typeof delivStoreBench === 'function') delivStoreBench($('#sdDeliv'), s);",
    'storeDetail 配送工作台')

# ---------- 9. delivery-center.js 全文：拼在 secHR 之前（与 delivery-ui.js 同位置） ----------
html = must_replace_once(html, "function secHR(B, tab) {",
    "/* ================= 总部配送管理中心（sandbox/delivery-center.js 拼入，务必与源文件同步改） ================= */\n"
    + center_src.rstrip('\n') + "\n\nfunction secHR(B, tab) {",
    'delivery-center.js 插入点')

# ---------- 10. appr.js：新审批类型 + 执行时落地范围调整 + 种子类型 ----------
html = must_replace_once(html,
    "  { type: '组织调整', dept: '人力资源中心', exec: '执行调整', money: false },",
    "  { type: '组织调整', dept: '人力资源中心', exec: '执行调整', money: false },\n" + APPR_TYPE_NEW.rstrip('\n'),
    'APPR_TYPES 配送区域调整')
html = must_replace_once(html,
    "  if (a.orgChange && typeof deptById === 'function') {",
    ZONE_HOOK + "  if (a.orgChange && typeof deptById === 'function') {",
    'execAppr zoneChange')
html = must_replace_once(html,
    "str: '重大投资', cs: '预算申请' };",
    TYPEBYDLV,
    'typeByDept dlv')

# ---------- 11. delivery.js：台账带 provider（服务商账单按家分）+ 休息班次 + 投诉标签 ----------
html = must_replace_once(html,
    "  timeout: '配送超时', lost: '订单丢失',\n};",
    "  timeout: '配送超时', lost: '订单丢失',\n" + COMPLAINT_LABEL + "};",
    'DELIV_ANOMALY_LABEL complaint')
html = must_replace_once(html,
    "st.ledger.push({ id: o.id, day: delivNow().day, storeId: o.storeId, type: o.type, amount: o.amount, fee: o.fee,",
    "st.ledger.push({ id: o.id, day: delivNow().day, storeId: o.storeId, type: o.type, provider: o.provider || null, amount: o.amount, fee: o.fee,",
    '取消台账 provider')
html = must_replace_once(html,
    "st.ledger.push({ id: order.id, day: delivNow().day, storeId: order.storeId, type: order.type, amount: order.amount, fee: order.fee,",
    "st.ledger.push({ id: order.id, day: delivNow().day, storeId: order.storeId, type: order.type, provider: order.provider || null, amount: order.amount, fee: order.fee,",
    '签收台账 provider')
html = must_replace_once(html,
    "  (st.riders || []).forEach(function (r) { r.status = 'idle'; r.load = 0; r.orders = []; });",
    RESTORE_NEW,
    'delivRestore 休息班次')

# ---------- 12. cross.js：考核“已提交部门”9 / 13 → 9 / 14 ----------
html = must_replace_once(html, "['已提交部门', '9 / 13']", "['已提交部门', '9 / 14']", 'cross 已提交部门')

# ---------- 终检 ----------
assert html.count('14 大中心') == 2, f"14 大中心期望 2 处，实际 {html.count('14 大中心')} 处"
assert '13 大中心' not in html, '还有 13 大中心残留'
assert html.count("id: 'dlv'") == 1, 'DEPTS dlv 条目数不对'
for k in ['dlvCenterHome', 'delivStoreBench', 'delivZoneRequest', 'delivProviderBill', 'delivMarkReconciled', 'delivComplaint', 'delivUrgeCooking', 'delivApplyZoneChange', 'dlvKpis']:
    assert k in html, f'{k} 没拼进去'
assert "dlv: 'truck'" in html, 'DICON dlv 缺失'

with io.open(PROTO, 'w', encoding='utf-8') as f:
    f.write(html)
print(f'OK: {orig_len} -> {len(html)} 字节 (+{len(html) - orig_len})')
print('检查：grep -c "dlvCenterHome\\|delivStoreBench\\|14 大中心" 应均 >0')
