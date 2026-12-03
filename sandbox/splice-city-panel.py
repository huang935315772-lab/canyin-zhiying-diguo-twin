#!/usr/bin/env python3
"""把城市总览改动拼进原型 twin.html（只改原型，不动 twin-repo/游戏仓库）。
用法：python3 splice-city-panel.py
规则：全部编辑在内存里做完、断言计数后一次写盘；中途失败不写盘。"""
import io, re, sys

PROTO = '/home/hatch/workspace/game-dev/ui-framework/prototype/twin.html'
SANDBOX = '/home/hatch/workspace/game-dev/sandbox'

def read(p):
    with io.open(p, encoding='utf-8') as f:
        return f.read()

def must_replace_once(s, old, new, label):
    n = s.count(old)
    assert n == 1, f'{label}: 期望 1 处，实际 {n} 处'
    return s.replace(old, new, 1)

def must_replace_all(s, old, new, expect, label):
    n = s.count(old)
    assert n == expect, f'{label}: 期望 {expect} 处，实际 {n} 处'
    return s.replace(old, new)

html = read(PROTO)
orig_len = len(html)

# ---------- 0. 前置检查：日期锚点必须已在 ----------
assert 'GAME_ANCHOR_DATE' in html and '2026年12月3日' in html, '日期锚点不在 twin.html 里，先等日期改造落定'
assert 'cityPanelValues' not in html, '已拼过城市数据？先检查'

# ---------- 1. CSS：城市面板新增样式（接在 .heatLg i 规则后） ----------
css = read(f'{SANDBOX}/citypanel.css')
html = must_replace_once(html,
    "  .heatLg i { width: 9px; height: 9px; border-radius: 50%; display: inline-block; margin-right: 4px; }\n",
    "  .heatLg i { width: 9px; height: 9px; border-radius: 50%; display: inline-block; margin-right: 4px; }\n" + css,
    'CSS 插入点')

# ---------- 2. 面板 HTML：整块 <aside> 替换 ----------
panel_html = read(f'{SANDBOX}/citypanel-html.html').strip('\n')
start = html.index('<aside id="cityPanel"')
end = html.index('</aside>', start) + len('</aside>')
html = html[:start] + panel_html + html[end:]

# ---------- 3. 渲染代码：替换静态 heat IIFE ----------
render_js = read(f'{SANDBOX}/citypanel-render.js')
hstart = html.index('(function heat() {')
hend = html.index('})();', hstart) + len('})();')
html = html[:hstart] + render_js.rstrip('\n') + html[hend:]

# ---------- 4. citystats.js：拼在存档块之前 ----------
citystats = read(f'{SANDBOX}/citystats.js')
anchor = "/* ================= twin 本地存档 v1.0：twinsave.js 快照/恢复 + save.js 存档系统 ================= */"
html = must_replace_once(html, anchor,
    "/* ================= 城市数据 · 广州真实数据 + 游戏动态联动（sandbox/citystats.js 拼入，务必与源文件同步改） ================= */\n"
    + citystats.rstrip('\n') + "\n\n" + anchor,
    'citystats 插入点')

# ---------- 5. store.js sel：15 个 city* 薄代理（接在 activeProjects 后） ----------
sel_add = """    /* 城市数据（广州）：派生指标在 sandbox/citystats.js 里算，这里只留薄代理；
     * citystats.js 未加载时回退到 0/空值，不抛错 */
    cityFacts: function () { return (typeof CITY_REAL !== 'undefined') ? CITY_REAL : null; },
    cityMarketDay: function () { if (typeof cityMarketDay === 'function') return cityMarketDay(sel.day()); return 0; },
    cityMarketDaySoFar: function () { if (typeof cityMarketDaySoFar === 'function') return cityMarketDaySoFar(sel.day(), sel.min()); return 0; },
    cityStoreCount: function () { if (typeof cityStoreCount === 'function') return cityStoreCount(sel.day()); return 0; },
    cityOurShare: function () { if (typeof cityOurShare === 'function') return cityOurShare(sel.day(), sel.min()); return 0; },
    cityDistrictStats: function () { if (typeof cityDistrictStats === 'function') return cityDistrictStats(sel.day()); return []; },
    cityFlowCurve: function () { if (typeof cityFlowCurve === 'function') return cityFlowCurve(sel.day(), sel.min()); return null; },
    cityWeather: function () { if (typeof cityWeather === 'function') return cityWeather(sel.day()); return null; },
    cityRivals: function () { if (typeof cityRivals === 'function') return cityRivals(); return null; },
    cityCategoryHeat: function () { if (typeof cityCategoryHeat === 'function') return cityCategoryHeat(); return []; },
    cityPrices: function () { if (typeof cityPrices === 'function') return cityPrices(sel.day()); return []; },
    cityEventsToday: function () { if (typeof cityEventsToday === 'function') return cityEventsToday(sel.day()); return null; },
    cityDelivery: function () { if (typeof cityDelivery === 'function') return cityDelivery(); return null; },
    cityShareTrend: function (days) { if (typeof cityShareTrend === 'function') return cityShareTrend(days || 7); return { rows: [], avg: 0, recorded: 0 }; },
    cityPanelValues: function () { if (typeof cityPanelValues === 'function') return cityPanelValues(sel.day(), sel.min()); return null; },
"""
ap = "    activeProjects: function () { var l = state.projects.list; if (!l) return []; return l.filter(function (p) { return p.st === '进行中'; }); },\n"
html = must_replace_once(html, ap, ap + sel_add, 'sel.city* 插入点')

# ---------- 6. sim.js 配送计数 + 小数进位分流（twin.html 内的旧版 sim.js 副本） ----------
html = must_replace_once(html,
    "  today: { rev: 0, profit: 0, orders: 0, customers: 0 },",
    "  today: { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 },",
    'SIM.today 字面量')
html = must_replace_all(html,
    "SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0 };",
    "SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };",
    2, 'SIM.today 重置（日边界 + reset）')
html = must_replace_once(html,
    "  f.todayArrived = 0; f.todayPaid = 0; f.todayRev = 0;",
    "  f.todayArrived = 0; f.todayPaid = 0; f.todayRev = 0; f.todayDeliv = 0;",
    'settleDay 重置')
html = must_replace_once(html,
    "accDeliver: 0, accEat: 0",
    "accDeliver: 0, accDelivFrac: 0, accEat: 0",
    'flowState 字面量 accDelivFrac')
html = must_replace_once(html,
    "todayPaid: 0, todayRev: 0, customers:",
    "todayPaid: 0, todayRev: 0, todayDeliv: 0, customers:",
    'flowState 字面量 todayDeliv')
html = must_replace_once(html,
    "  const d = Math.floor(m * 0.3); f.delivering += d; f.served += (m - d);",
    "  /* 配送分流 30%：用小数进位累加（accDelivFrac），不直接 floor(m*0.3)——\n   * 每步 m 只有 1–3 单时 floor 恒为 0，聚合门店永远 0 外卖，与设计 30% 不符 */\n"
    "  f.accDelivFrac = (f.accDelivFrac || 0) + m * 0.3; const d = Math.floor(f.accDelivFrac); f.accDelivFrac -= d; f.delivering += d; f.served += (m - d);",
    '_flowStep 配送分流')
html = must_replace_once(html,
    "  let paidStep = 0;",
    "  let paidStep = 0, paidDeliv = 0;",
    '_flowStep paidDeliv 声明')
html = must_replace_once(html,
    "m = Math.min(f.delivering, Math.floor(f.accDeliver)); f.accDeliver -= m; f.delivering -= m; f.paid += m; paidStep += m;",
    "m = Math.min(f.delivering, Math.floor(f.accDeliver)); f.accDeliver -= m; f.delivering -= m; f.paid += m; paidStep += m; paidDeliv += m;",
    '_flowStep 配送结账计数')
html = must_replace_once(html,
    "    f.todayPaid += paidStep; f.todayRev += rev;",
    "    f.todayPaid += paidStep; f.todayRev += rev;\n    f.todayDeliv = (f.todayDeliv || 0) + paidDeliv; SIM.today.deliv = (SIM.today.deliv || 0) + paidDeliv;",
    '_flowStep 配送累计')
# 旗舰店逐客结账：delivery 顾客计入配送（正则容忍缩进差异）
pat = re.compile(r"(f\.paid\+\+; f\.todayPaid\+\+; f\.todayRev \+= c\.ticket;\n\s*)SIM\.today\.orders\+\+; SIM\.today\.rev \+= c\.ticket;")
html, n = pat.subn(r"\1if (c.delivery) { f.todayDeliv = (f.todayDeliv || 0) + 1; SIM.today.deliv = (SIM.today.deliv || 0) + 1; }\n          SIM.today.orders++; SIM.today.rev += c.ticket;", html)
assert n == 1, f'旗舰店配送计数：期望 1 处，实际 {n} 处'

# ---------- 7. 刷新接线 ----------
html = must_replace_once(html,
    "setInterval(() => { if (speed <= 0) return; refreshBottom(); }, 2000);",
    "setInterval(() => { if (speed <= 0) return; refreshBottom(); if (typeof refreshCityPanel === 'function') refreshCityPanel(); }, 2000);",
    '2 秒刷新间隔')
html = must_replace_once(html,
    "if (SIM.min > 420) { const _nowMin = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nowMin - 420); } /* 7:00 开市 → 当前时间，今日数字从真实客流累计起 */\nif (typeof refreshBottom === 'function') refreshBottom();",
    "if (SIM.min > 420) { const _nowMin = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nowMin - 420); } /* 7:00 开市 → 当前时间，今日数字从真实客流累计起 */\nif (typeof refreshBottom === 'function') refreshBottom();\nif (typeof refreshCityPanel === 'function') refreshCityPanel();",
    '启动刷新（SIM.bind 补跑后）')
html = must_replace_once(html,
    "if (typeof GAME !== 'undefined' && GAME.on) { GAME.on('money', updateTopCounters); GAME.on('stores', updateTopCounters); }",
    "if (typeof GAME !== 'undefined' && GAME.on) { GAME.on('money', updateTopCounters); GAME.on('stores', updateTopCounters); }\n"
    "if (typeof GAME !== 'undefined' && GAME.on && typeof refreshCityPanel === 'function') { GAME.on('stores', refreshCityPanel); GAME.on('time', refreshCityPanel); }",
    'GAME 事件订阅')
html = must_replace_once(html,
    "  if (cpClose && panel) cpClose.addEventListener('click', function () { panel.classList.remove('open'); });",
    "  if (cpClose && panel) cpClose.addEventListener('click', function () { panel.classList.remove('open'); });\n"
    "  var cpMore = document.getElementById('cpMore'); if (cpMore) cpMore.addEventListener('click', function () { if (typeof openSheet === 'function') openSheet('city', '广州市场'); });",
    'cpMore 点击')

# ---------- 8. sheet 接线：DEF + renderSection + 经营分析页签 ----------
html = must_replace_once(html,
    "const DEF = { stores: '门店总览', analysis: '损益总览', hq: '总部总览', supply: '库存监控', hr: '人才总览', market: '进行中活动', develop: '全国版图', settings: '' };",
    "const DEF = { stores: '门店总览', analysis: '损益总览', hq: '总部总览', supply: '库存监控', hr: '人才总览', market: '进行中活动', develop: '全国版图', city: '广州市场', settings: '' };",
    'openSheet DEF')
html = must_replace_once(html,
    "  if (k === 'develop') return secDevelop(B, tab);",
    "  if (k === 'develop') return secDevelop(B, tab);\n  if (k === 'city') return secCity(B, tab);",
    'renderSection 分发')
html = must_replace_once(html,
    "  setTabs(['损益总览', '单店对比', '成本中心'], tab);",
    "  setTabs(['损益总览', '单店对比', '成本中心', '城市市场'], tab);",
    'secAnalysis 页签')
html = must_replace_once(html,
    "  const pl = [['营业收入', 286.4, 100, '+12.6%'], ['食材成本', -94.5, 33.0, '+14.8%'],",
    "  if (tab === '城市市场') return cityMarketTab(B);\n  const pl = [['营业收入', 286.4, 100, '+12.6%'], ['食材成本', -94.5, 33.0, '+14.8%'],",
    'secAnalysis 城市市场分支')

# ---------- 写盘（一次） ----------
with io.open(PROTO, 'w', encoding='utf-8') as f:
    f.write(html)
print(f'OK: {orig_len} -> {len(html)} 字节 (+{len(html) - orig_len})')
print('检查：grep -c "cityPanelValues\\|cityDrawHeat\\|secCity\\|cityMarketTab" 应为 4 类均 >0')
