#!/usr/bin/env python3
"""从 twin.html 机械提取手机端复用的壳与页签，生成 mobile-sections.js + mobile.html。

只做逐字提取，不改写业务逻辑（引号/锚点坑：用 JS 感知的扫描器数括号，
不用字符串替换）。提取清单见 mobile-sections.js 头注释。
用法：python3 ~/workspace/twin-repo/sandbox/build-mobile-twinrepo.py
（ROOT 写死 twin-repo，含三处漂移修正；v2.25 发布时自 /tmp 落盘进仓库留存。）
twin.html 改动后重新跑本脚本即可同步；不要手改生成段。
"""
import re
import sys
from pathlib import Path

ROOT = Path.home() / 'workspace' / 'twin-repo'
TWIN = ROOT / 'twin.html'
OUT_SECTIONS = ROOT / 'mobile-sections.js'
OUT_HTML = ROOT / 'mobile.html'

twin = TWIN.read_text(encoding='utf-8')


def region(start_marker, end_marker):
    i = twin.index(start_marker)
    j = twin.index(end_marker, i + len(start_marker))
    return twin[i:j]


def extract_js_function(src, name, start_from=0):
    """JS 感知提取：跳过字符串/模板/注释数括号，返回 function name(...) {...} 全文。"""
    m = re.search(r'function ' + re.escape(name) + r'\s*\(', src[start_from:])
    if not m:
        raise ValueError('function %s not found' % name)
    start = start_from + m.start()
    i = src.index('{', start)
    depth = 0
    j = i
    state = 'code'  # code | sq | dq | tpl | line | block
    tpl_stack = []  # 模板内 ${} 的括号深度栈
    while j < len(src):
        ch = src[j]
        nxt = src[j + 1] if j + 1 < len(src) else ''
        if state == 'code':
            if ch == "'" :
                state = 'sq'
            elif ch == '"':
                state = 'dq'
            elif ch == '`':
                state = 'tpl'
            elif ch == '/' and nxt == '/':
                state = 'line'
                j += 1
            elif ch == '/' and nxt == '*':
                state = 'block'
                j += 1
            elif ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0:
                    return src[start:j + 1]
        elif state == 'sq':
            if ch == '\\':
                j += 1
            elif ch == "'":
                state = 'code'
            elif ch == '\n':
                raise ValueError('unterminated string in %s' % name)
        elif state == 'dq':
            if ch == '\\':
                j += 1
            elif ch == '"':
                state = 'code'
            elif ch == '\n':
                raise ValueError('unterminated string in %s' % name)
        elif state == 'tpl':
            if ch == '\\':
                j += 1
            elif ch == '`':
                state = 'code'
            elif ch == '$' and nxt == '{':
                tpl_stack.append(depth)
                depth += 1
                j += 1
        elif state == 'line':
            if ch == '\n':
                state = 'code'
        elif state == 'block':
            if ch == '*' and nxt == '/':
                state = 'code'
                j += 1
        j += 1
    raise ValueError('unbalanced braces in %s' % name)


def check_no_backtick(text, label):
    if '`' in text:
        raise ValueError('backtick found in %s (extractor cannot handle template literals safely)' % label)


# ---------- 1. CSS：twin 的 <style> 整块 ----------
css_start = twin.index('<style>')
css_end = twin.index('</style>', css_start)
CSS = twin[css_start + len('<style>'):css_end]
assert '@media (max-width: 960px) and (orientation: landscape)' in CSS, 'twin CSS 缺小屏横屏规则'
assert '#sheetWrap' in CSS and '#cityPanel' in CSS and '.mFab' in CSS

# ---------- 2. body 壳：从 <div id="twin"> 到 data.js 脚本之前 ----------
# （v1.1 起 twin.html 不再静态加载 echarts/tabulator/china.js，改走
#  mountChart/mountTable/ensureChina 懒加载，故 body 结束锚点改用 data.js）
body_start = twin.index('<div id="twin">')
body_end = twin.index('<script src="data.js"></script>')
BODY = twin[body_start:body_end]
for need in ['id="top"', 'id="rail"', 'id="center"', 'id="districts"', 'id="tradeCard"',
             'id="cityPanel"', 'id="bottom"', 'id="ticker"', 'id="btnMenu"', 'id="btnCity"',
             'id="rotateHint"', 'id="toast"', 'id="evPanel"', 'id="sheetWrap"',
             'id="sheetBody"', 'id="sheetTabs"', 'id="sheetTitle"', 'id="sheetCrumb"',
             'id="sheetExport"', 'id="sheetX"', 'id="stCash"', 'id="ckDay"',
             'id="bkRev"', 'id="bkOrd"', 'id="bkFlow"', 'id="rankList"',
             'id="cpCurveCv"', 'id="heatCv"', 'id="cpDistricts"', 'id="cpRivals"']:
    assert need in BODY, 'body 壳缺 %s' % need
# 地图加载提示（手机独有）：数字先行、地图随后
MAP_LOADING = ('    <div id="mapLoading"><div class="big">地图加载中…</div>'
               '<div>数字已就绪，地图随后就来。<br>弱网时请稍等，广州地图数据较大。</div>'
               '<button class="actBtn" id="mapRetry" style="display:none">重试加载地图</button></div>\n')
BODY = BODY.replace('  <div id="center">\n',
                    '  <div id="center">\n' + MAP_LOADING, 1)

# ---------- 3. JS 区域（按注释锚点切片） ----------
clock = region('/* ---- clock state ---- */',
               '/* ---- svg icon set (stroke, professional) ---- */')
icons = region('/* ---- svg icon set (stroke, professional) ---- */',
               '/* ---- left rail ---- */')
rail = region('/* ---- left rail ---- */',
              '/* ================= 地图顶部区县 tabs')
districts = region('/* ================= 地图顶部区县 tabs',
                   '/* ---- ranking + dynamic todos + shell quick actions ---- */')
districts = districts.rstrip() + "\n\nMAPTABS.render('广州');\n"
ranking = region('/* ---- ranking + dynamic todos + shell quick actions ---- */',
                 '/* ================= 城市总览 · 动态渲染')
events = region('/* ---- dynamic events ---- */',
                '/* ---- transport controls ---- */')
transport = region('/* ---- transport controls ---- */',
                   '/* ---- professional management suite ---- */')
biz = region('/* ---- professional management suite ---- */',
             'let sheetTable = null')
sheet = region('let sheetTable = null',
               '/* ================= 门店管理 ================= */')
# 去重（显式）：这两行顶层声明由先加载的 sandbox/hq.js 提供，提取段内删去防重复声明
for _dup in ['const _assetPromises = {};\n', 'let _tableSeq = 0;\n']:
    assert sheet.count(_dup) == 1, _dup
    sheet = sheet.replace(_dup, '', 1)
for label, text in [('clock', clock), ('icons', icons), ('rail', rail),
                    ('districts', districts), ('ranking', ranking), ('events', events),
                    ('transport', transport), ('biz', biz), ('sheet', sheet)]:
    check_no_backtick(text, label)
    assert text.strip(), 'empty region %s' % label

# ---------- 4. 页签函数（逐个提取；sandbox 已有且一致的不提，只提 twin 独有的） ----------
FN_NAMES = ['secStores', 'storeDetail', 'secAnalysis', 'secMonthPL', 'secPLDisplay', 'secWan', 'secHQ', 'hqApprovals',
            'renderMod', 'secSupply', 'secMarket', 'secDevelop', 'secSettings',
            'openProfile', 'renderProjDetail']
fns = {}
for name in FN_NAMES:
    fns[name] = extract_js_function(twin, name)
    check_no_backtick(fns[name], name)
# CAMPS：secMarket 前的 let 语句
ci = twin.index('let CAMPS = [')
cj = twin.index('];', ci) + 2
CAMPS = twin[ci:cj]
check_no_backtick(CAMPS, 'CAMPS')

sections = []
sections.append('''/* ============================================================================
 * mobile-sections.js · 手机端复用的 twin 页签与壳逻辑（机械提取，勿手改）
 * 来源：twin-repo/twin.html，由 /tmp/build-mobile-twinrepo.py 生成（v2.18 临时脚本）。
 * twin.html 改动后重跑 python3 build-mobile.py 即可同步；手改这里会在下次
 * 生成时被覆盖。提取时逐字原样，不改写业务逻辑。
 *
 * 提取内容：
 *   壳逻辑（与 PC 同款）：IC/ic/DICON 描边 SVG 图标、renderClock/refreshBottom、
 *   左导航 NAV、商圈 TRADES/DISTS、门店排名、城市事件 EVENTS/ticker、速度控制、
 *   BIZ 种子 + GAME.wireBIZ、setTabs/openSheet/renderSection/closeSheet、
 *   导出 CSV、openProfile（员工档案）。
 *   页签（twin 独有、sandbox 里没有或已过时）：secStores/storeDetail、
 *   secAnalysis、secHQ（密集表格版 + 跨部门系统页签）、hqApprovals（即 renderAppr）、
 *   renderMod（去 emoji 版）、secSupply、secMarket、secDevelop、secSettings、
 *   renderProjDetail（变更状态与 APPR 联动版）。
 * 不提的（直接走 sandbox/*.js 同一批源文件）：secHR、renderWb、deptWorkbench、
 *   renderCrossHub、crossProj、renderAppr、renderPlanList、renderPipelineTab、
 *   secDelivery、secCity、cityMarketTab、delivStoreBench、dlvCenterHome、renderEco、
 *   updateTopCounters（含 GAME.on 订阅，expand.js 里与 twin 逐字一致）。
 * 覆盖关系（后加载者胜）：本文件在 sandbox 模块之后加载，secHQ / hqApprovals /
 *   renderMod / renderProjDetail 会覆盖 sandbox 里的旧版（卡片墙总览、旧审批中心、
 *   带 emoji 的工作台模块、不同步变更状态的项目详情），以 twin 为准。
 * ========================================================================== */
''')
sections.append('/* ---- svg icon set + toast（twin） ---- */\n' + icons.strip())
sections.append('/* ---- clock + bottom live numbers（twin） ---- */\n' + clock.strip())
sections.append('/* ---- left rail NAV（twin） ---- */\n' + rail.strip())
sections.append('/* ---- districts + trade card（twin） ---- */\n' + districts.strip())
sections.append('/* ---- ranking + sparklines（twin） ---- */\n' + ranking.strip())
sections.append('/* ---- dynamic events + ticker（twin） ---- */\n' + events.strip())
sections.append('/* ---- transport controls（twin） ---- */\n' + transport.strip())
sections.append('/* ---- BIZ seed + wireBIZ（twin，与 mobile 旧种子同值） ---- */\n' + biz.strip())
sections.append('/* ---- sheet vars + setTabs/openSheet/renderSection（twin） ---- */\n' + sheet.strip())
sections.append('/* ---- sections only in twin（sandbox 里没有或已过时） ---- */\n' + CAMPS + '\n\n' +
                '\n\n'.join(fns[n] for n in FN_NAMES))
OUT_SECTIONS.write_text('\n\n'.join(sections) + '\n', encoding='utf-8')

# ---------- 5. mobile.html ----------
MOBILE_CSS = '''
/* ============ 手机独有覆盖（只做形态适配，不改 twin 的设计） ============
 * twin 自带的 ≤960px 横屏规则是底子；这里只把触控目标抬到 ≥44px、
 * 并修正加高后的顶栏/底栏行高对应的浮层偏移。竖屏提示沿用 twin 的。 */
@media (max-width: 960px) and (orientation: landscape) {
  #twin { grid-template-rows: 48px 1fr 56px 48px; }
  #top { overflow-x: auto; scrollbar-width: none; }
  #top::-webkit-scrollbar { display: none; }
  #top .tbtn { min-width: 44px; min-height: 44px; }
  #rail button { min-height: 44px; }
  #districts button { min-height: 44px; }
  #sheetTabs button { min-height: 44px; padding: 10px 14px; }
  #sheet .sh .x { min-width: 44px; min-height: 44px; }
  .actBtn { min-height: 44px; }
  .tkBtn { min-height: 44px; }
  .spd button { min-width: 44px; min-height: 44px; }
  .mFab { min-height: 44px; top: 56px; }
  #cityPanel .cpX { min-width: 44px; min-height: 44px; }
  /* 城市总览面板：✕（.cpX，手机端才显示，absolute 右上角）与标题行的
   * 「更多 ›」（margin-left:auto 顶到右端）完全重叠，点「更多」实际点到 ✕，
   * 面板直接关掉、弹层打不开。标题行留 50px 右边距给 ✕，「更多」本身
   * 抬到 44px 触控高度。 */
  #cityPanel h3 { padding-right: 50px; }
  #cityPanel h3 .more { min-height: 44px; display: inline-flex; align-items: center; padding: 0 8px; }
  #tradeCard .x { min-width: 44px; min-height: 44px; }
  .formGrid input, .formGrid select { min-height: 44px; }
  #dmCtl .tbtn { min-width: 44px; min-height: 44px; }
  /* twin 的 #dmCtl 规则落在未闭合的竖屏 media query 里，横屏下不生效，
   * 两按钮上下叠放、半个被顶栏裁掉（PC 端同款问题，twin.html 本身也这样；
   * 这里只在手机覆盖层里修，不动 twin.html） */
  #dmCtl { display: flex; gap: 6px; align-items: center; }
  #dmCtl .tbtn { width: auto; padding: 0 10px; }
  /* twin 的 #dmCityMenu 全套规则（定位/层级/背景/按钮纵排）也落在未闭合的
   * 竖屏 query 里，横屏下全灭：菜单只剩 position:fixed+right:10px，变成一条
   * 透明横条压在商圈芯片行下面，点按落在芯片上、切城失效。这里把 twin
   * 原规则照搬回来（只把按钮抬到 44px），不动 twin.html */
  #dmCityMenu { position: fixed; top: 52px; right: 10px; z-index: 900; background: rgba(16,22,30,.97); border: 1px solid rgba(243,194,107,.4); border-radius: 12px; padding: 6px; min-width: 240px; box-shadow: 0 10px 30px rgba(0,0,0,.45); }
  #dmCityMenu button { display: block; width: 100%; min-height: 44px; text-align: left; background: none; border: none; color: #EDEAE0; font: inherit; font-size: 13px; font-weight: 700; padding: 8px 10px; border-radius: 8px; cursor: pointer; }
  #dmCityMenu button:hover { background: rgba(243,194,107,.14); }
  #top { gap: 6px; }
  #evPanel { bottom: 160px; }
  #sheetBody .miniCard { overflow-x: auto; }
}
/* 地图加载提示（手机独有）：盖在地图区，数字先行、地图随后 */
#mapLoading { position: absolute; inset: 0; z-index: 4; display: flex; flex-direction: column;
  gap: 10px; align-items: center; justify-content: center; color: #8FA6BE; font-weight: 800;
  font-size: 13px; background: rgba(11,21,34,.88); text-align: center; padding: 20px;
  pointer-events: auto; }
#mapLoading .big { font-size: 16px; color: #F2F7FD; }
'''

SANDBOX_SCRIPTS = ['store.js', 'ledger.js', 'hq.js', 'wb.js', 'talent.js', 'portraits.js', 'immersion.js', 'immersion-ui.js', 'geobase.js', 'expand.js', 'appr.js',
                   'cross.js', 'proj.js', 'life.js', 'sim.js', 'delivery.js',
                   'citystats.js', 'citypanel-render.js', 'twinsave.js', 'save.js',
                   'save-cloud.js', 'delivery-map.js', 'delivery-center.js',
                   'delivery-ui.js',
                   # v1.3 七系统 16 文件：顺序与 tests/unit/newmods-harness.js 的
                   # NEWMOD_LOAD_ORDER 对齐（finance 十文件固定序不可乱）
                   'credit/credit.js', 'bank/bank.js', 'competition/rivals.js',
                   'customer/customers.js', 'member/member.js', 'dish/dishes.js', 'customer/cust2.js', 'employee/emp3.js',
                   'acquire/acquire.js', 'franchise/franchise.js', 'capital/capital.js',
                   'finance/accounting.js', 'finance/ledger.js', 'finance/statements.js',
                   'finance/adjustments.js', 'finance/forecast.js', 'finance/wacc.js',
                   'finance/dcf.js', 'finance/multiples.js', 'finance/valuation.js',
                   'finance/valuation-report.js', 'crisis/crisis.js', 'kitchen/kitchen.js',
                   'brands/brands.js', 'platform/platforms.js', 'storeops/storeops.js', 'marketing/abtest.js']
scripts = '\n'.join('  <script src="sandbox/%s"></script>' % s for s in SANDBOX_SCRIPTS)

html = '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<title>行无疆 · 手机端</title>
<link rel="stylesheet" href="vendor/maplibre-gl.css">
<link href="vendor/tabulator.min.css" rel="stylesheet">
<script type="importmap">{ "imports": { "three": "./vendor/three.module.js", "three/addons/": "./vendor/addons/" } }</script>
<style>''' + CSS + '''</style>
<style>''' + MOBILE_CSS + '''</style>
</head>
<body>
''' + BODY + '''<script src="vendor/echarts.min.js"></script>
<script src="vendor/tabulator.min.js"></script>
<script src="data.js"></script>
<script src="china.js"></script>
<script>
/* 最小垫片：$ / fmt（sandbox 模块与 mobile-sections.js 共用；其余全局量全部来自
 * sandbox 模块或 mobile-sections.js 的提取段，这里不补业务逻辑）。 */
const $ = s => document.querySelector(s);
const fmt = n => '¥' + Math.round(n).toLocaleString('zh-CN');
</script>
<!--
  加载顺序：与 tests/unit/harness.js 的 LOAD_ORDER 一致（store → hq → wb → talent →
  expand → appr → cross → proj → life → sim → delivery → citystats →
  citypanel-render（城市总览/广州市场）→ twinsave → save → save-cloud（云同步，
  只读 window.TwinCloud，不写 Supabase 代码）→ delivery-map → delivery-center →
  delivery-ui），再加 mobile-sections.js（twin 提取段，覆盖旧版 secHQ 等）
  与 mobile-shell.js（手机独有接线：启动、地图、滑动审批、底栏点按）。
  sandbox/ 是唯一事实来源；twin.html 本身、game-repo、twin 仓库根目录 index.html 一概不动。
-->
''' + scripts + '''
<script src="mobile-sections.js"></script>
<script src="mobile-shell.js"></script>
</body>
</html>
'''
OUT_HTML.write_text(html, encoding='utf-8')
print('mobile-sections.js: %d bytes' % OUT_SECTIONS.stat().st_size)
print('mobile.html: %d bytes' % OUT_HTML.stat().st_size)
