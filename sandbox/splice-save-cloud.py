#!/usr/bin/env python3
"""把 twin 云存档（Supabase 同步层）拼进原型 twin.html（只改原型，不动 twin-repo/游戏仓库）。
用法：python3 splice-save-cloud.py
规则：全部编辑在内存里做完、断言计数后一次写盘；中途失败不写盘。
同步校验：拼入的 save-cloud.js 片段必须与 sandbox 源码逐字一致。
改动只限三处：① save-cloud.js 全文拼在 save.js 启动行之后；
② 设置页把「云存档自动同步」从静态数组里抽出来做真实开关行 + #cloudBox；
③ 其余开关的通用切换排除云开关，改调 twinCloudWireSettings(B)。
其余功能、存档格式（format=1）、twin_save_v1 键一律不动。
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

html = read(PROTO)
cloud_src = read(f'{SANDBOX}/save-cloud.js')
orig_len = len(html)

assert 'twinCloud' not in html, '已拼过云存档？先检查'
assert 'TWIN_CLOUD_SLOT' not in html, '已拼过云存档？先检查'

# ---------- 1. save-cloud.js 全文：拼在 save.js 启动行之后、配送地图之前 ----------
# 位置要求：在 twinSaveBoot()/twinSaveInstallAuto() 之后（云同步读 twin_save_v1，
# 依赖本地存档已启动）；在 delivery-map 之前无硬性要求，只求与 save.js 相邻、易核查。
anchor = """if (typeof refreshBottom === 'function') refreshBottom();
if (typeof renderClock === 'function') renderClock();

/* ================= 地图配送网络（sandbox/delivery-map.js 拼入，务必与源文件同步改） ================= */"""
html = must_replace_once(html, anchor,
    "if (typeof refreshBottom === 'function') refreshBottom();\n"
    "if (typeof renderClock === 'function') renderClock();\n"
    "\n"
    "/* ================= twin 云存档 v1.0 · Supabase 同步（sandbox/save-cloud.js 拼入，务必与源文件同步改） ================= */\n"
    "/* 复用 V20 手机游戏的云存档模式（同一项目、同一张 game_saves 表、邮箱魔法链接登录、fetch 直调 REST）；\n"
    " * 槽位用 'twin-main'（与手机游戏的 'main' 槽隔离，互不覆盖）；冲突时云端新不静默覆盖，弹确认二选一。 */\n"
    + cloud_src.rstrip('\n') + "\n\n"
    "/* 云存档启动：恢复会话与开关状态（登录回跳后收 access_token；开关开着且已登录时开始自动同步）。 */\n"
    "twinCloudBoot();\n"
    "\n"
    "/* ================= 地图配送网络（sandbox/delivery-map.js 拼入，务必与源文件同步改） ================= */",
    'save-cloud.js 插入点')

# ---------- 2a. 设置页：把云存档行从静态数组里抽出来 ----------
html = must_replace_once(html,
    "[['☁️', '云存档自动同步', '主存档 · Supabase', true], ",
    "",
    '设置页静态数组去云行')
# 注意：上一步删掉首行后数组只剩单 '['（原 '[[' 的第一个是数组开括号，
# 第二个是首行开括号），锚点用 "['🏙'"，替换时再把 '[[' 补回来。
html = must_replace_once(html,
    "  B.innerHTML = '<div class=\"miniCard glass\" style=\"max-width:640px\"><h4>系统设置</h4>' +\n    ['🏙'",
    "  B.innerHTML = '<div class=\"miniCard glass\" style=\"max-width:640px\"><h4>系统设置</h4>' +\n"
    "    '<div class=\"setRow\"><span>☁️ 云存档自动同步</span><span class=\"sd\" id=\"cloudSetSub\">主存档 · Supabase</span><span class=\"tgl\" id=\"cloudTgl\"></span></div>' +\n"
    "    '<div id=\"cloudBox\"></div>' +\n"
    "    [['🏙'",
    '设置页云开关行')

# ---------- 2b. 设置页：通用开关切换排除云开关，改调真实接线 ----------
html = must_replace_once(html,
    "  B.querySelectorAll('.tgl').forEach(t => t.addEventListener('click', () => t.classList.toggle('on')));",
    "  B.querySelectorAll('.tgl:not(#cloudTgl)').forEach(t => t.addEventListener('click', () => t.classList.toggle('on')));\n"
    "  /* 云存档开关是真实开关（sandbox/save-cloud.js 接线），其余开关仍是本地展示项 */\n"
    "  if (typeof twinCloudWireSettings === 'function') twinCloudWireSettings(B);",
    '设置页开关接线')

# ---------- 校验后写盘（一次） ----------
assert html.count('twinCloudBoot();') == 1, 'twinCloudBoot 调用次数异常'
assert html.count('id="cloudTgl"') == 1, '云开关行次数异常'
assert html.count('id="cloudBox"') == 1, 'cloudBox 次数异常'
assert '云存档自动同步' in html, '云存档行丢了？'
assert cloud_src.rstrip('\n') in html, '拼入的 save-cloud.js 与 sandbox 源码不一致（漂移了？）'
assert html.count("if (typeof twinCloudWireSettings === 'function') twinCloudWireSettings(B);") == 1, '开关接线调用次数异常'

with io.open(PROTO, 'w', encoding='utf-8') as f:
    f.write(html)
print(f'OK: {orig_len} -> {len(html)} 字节 (+{len(html) - orig_len})')
print('检查：grep -c "twinCloud\\|cloudTgl\\|cloudBox" 应均 >0；其余开关行数不变')
