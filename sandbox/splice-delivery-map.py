#!/usr/bin/env python3
"""把地图配送网络（第 ③ 步）拼进原型 twin.html（只改原型，不动 twin-repo/游戏仓库）。
用法：python3 splice-delivery-map.py
规则：全部编辑在内存里做完、断言计数后一次写盘；中途失败不写盘。
前置：sandbox/delivery-map.js 与 tests/unit/delivery-map.test.js 已就绪；
  delivery.js（第 ② 步）落不落地都能拼（本模块只直读 GAME.state.delivery，
  store.js 里已有的 GAME.sel.deliv* 不用再加；本脚本不加新的 sel 代理）。
拼完必做：cd sandbox && ./test-all.sh && node tests/e2e/delivery-map.mjs
  （e2e 脚本已做幂等：DeliveryMap 已在页内时跳过注入与挂载，只做断言与截图）
注意：不要恢复 cityreal 自带的那条被隐藏的图层条（#crLayers 仍由 twin 外壳 CSS 隐藏）；
  配送开关与城市切换走本模块在顶栏挂的 #dmCtl。
"""
import io, sys

PROTO = '/home/hatch/workspace/game-dev/ui-framework/prototype/twin.html'
SANDBOX = '/home/hatch/workspace/game-dev/sandbox'

def read(p):
    with io.open(p, encoding='utf-8') as f:
        return f.read()

def must_replace_once(s, old, new, label):
    n = s.count(old)
    assert n == 1, f'{label}: 期望 1 处，实际 {n} 处'
    return s.replace(old, new, 1)

html = read(PROTO)
orig_len = len(html)
dm = read(f'{SANDBOX}/delivery-map.js')

# ---------- 0. 前置检查 ----------
assert html.count('DeliveryMap') == 5, 'twin.html 里 DeliveryMap 应恰好是第 ④ 步留下的 5 处守卫引用（3 行：注释 1 + typeof 行 3 + refresh 行 1），实际 %d 处' % html.count('DeliveryMap')
assert 'dmCityBtn' not in html, 'twin.html 里已有 dmCityBtn（拼过了？先检查）'
assert 'DM_OSRM_TABLE' in dm and 'DM_CITIES' in dm, 'delivery-map.js 顶部常量缺失：只拼函数会报 ReferenceError'

# ---------- 1. CSS：#dmCtl 顶栏开关 + 城市菜单（接在最后一条样式规则后） ----------
css = """  /* ---- 地图配送开关（delivery-map.js 的 mountControls 挂进顶栏） ---- */
  #dmCtl { position: relative; display: flex; gap: 6px; align-items: center; }
  #dmCtl .tbtn.off { opacity: .55; }
  #dmCityMenu { position: absolute; top: calc(100% + 6px); right: 0; z-index: 900; background: rgba(16,22,30,.97); border: 1px solid rgba(243,194,107,.4); border-radius: 12px; padding: 6px; min-width: 220px; box-shadow: 0 10px 30px rgba(0,0,0,.45); }
  #dmCityMenu button { display: block; width: 100%; text-align: left; background: none; border: none; color: #EDEAE0; font: inherit; font-size: 12px; font-weight: 700; padding: 8px 10px; border-radius: 8px; cursor: pointer; }
  #dmCityMenu button:hover { background: rgba(243,194,107,.14); }
  @media (max-width: 960px) { #dmCityMenu { position: fixed; top: 52px; right: 10px; } }
"""
anchor_css = "    #rotateHint button { background: linear-gradient(160deg, #F5A83D, #D97A06); color: #fff; border: none; font-family: inherit; font-weight: 900; font-size: 14px; padding: 11px 26px; border-radius: 10px; cursor: pointer; box-shadow: 0 4px 16px rgba(217,122,6,.45); }\n"
html = must_replace_once(html, anchor_css, anchor_css + css, 'CSS 插入点')

# ---------- 2. delivery-map.js 源码：拼在地图启动块之前（连同顶部常量一起） ----------
anchor_boot = "/* ---- map boot: the city IS the main interface ---- */"
html = must_replace_once(html, anchor_boot,
    "/* ================= 地图配送网络（sandbox/delivery-map.js 拼入，务必与源文件同步改） ================= */\n"
    + dm.rstrip('\n') + "\n\n" + anchor_boot,
    'delivery-map.js 插入点')

# ---------- 3. sel：不用加 ----------
# GAME.sel.deliv*（delivToday/delivOnTimeRate/delivActiveOrders 等）已在 store.js
# 与 twin.html 里，delivery-map.js 只直读 GAME.state.delivery，不走 sel，
# 所以这里不加新的 sel 代理，避免与 deliv* 重复。

# ---------- 4. bootMap 接线：开广州后接上地图、启动重建看守、挂顶栏开关 ----------
anchor_open = ("    CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: window.MOCK.stores.filter(s => s.city === '广州').map(s => s.name), rev: 253.7, score: 88 });\n"
               "    CITYREAL.syncClock(gDay, gMin / 60);\n")
html = must_replace_once(html, anchor_open, anchor_open +
    "    if (typeof DeliveryMap !== 'undefined') { DeliveryMap.attach(); DeliveryMap.bindCityreal(); DeliveryMap.mountControls(document.getElementById('top')); }\n",
    'bootMap 接线')

# ---------- 5. 2 秒刷新间隔：顺带重画配送四层 ----------
# 锚点含第 ② 步加的配送面板刷新句（renderSection('delivery'...)），须原样保留再追加。
html = must_replace_once(html,
    "setInterval(() => { if (speed <= 0) return; refreshBottom(); if (typeof refreshCityPanel === 'function') refreshCityPanel(); if (curSection === 'delivery' && typeof renderSection === 'function') renderSection('delivery', curTab || '今日订单'); }, 2000);",
    "setInterval(() => { if (speed <= 0) return; refreshBottom(); if (typeof refreshCityPanel === 'function') refreshCityPanel(); if (curSection === 'delivery' && typeof renderSection === 'function') renderSection('delivery', curTab || '今日订单'); if (typeof DeliveryMap !== 'undefined') DeliveryMap.refresh(); }, 2000);",
    '2 秒刷新间隔')

# ---------- 写盘（一次） ----------
with io.open(PROTO, 'w', encoding='utf-8') as f:
    f.write(html)
print(f'OK: {orig_len} -> {len(html)} 字节 (+{len(html) - orig_len})')
print('检查：grep -c "DeliveryMap\\|dmCityBtn" 应为 2 类均 >0')
print('拼完必跑：cd ~/workspace/game-dev/sandbox && ./test-all.sh && node tests/e2e/delivery-map.mjs')
