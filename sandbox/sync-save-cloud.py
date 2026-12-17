#!/usr/bin/env python3
"""把 sandbox/save-cloud.js 的最新内容同步到原型 twin.html 里已拼入的区域。
用法：python3 sync-save-cloud.py（只在改过 sandbox/save-cloud.js 后用；
首次拼入用 splice-save-cloud.py）。规则：只替换拼入区域内的源码，
其余部分不动；替换后断言拼入区与 sandbox 源码逐字一致，中途失败不写盘。
"""
import io

PROTO = '/home/hatch/workspace/game-dev/ui-framework/prototype/twin.html'
SANDBOX = '/home/hatch/workspace/game-dev/sandbox'

def read(p):
    with io.open(p, encoding='utf-8') as f:
        return f.read()

html = read(PROTO)
cloud_src = read(f'{SANDBOX}/save-cloud.js').rstrip('\n')

start_marker = " * 槽位用 'twin-main'（与手机游戏的 'main' 槽隔离，互不覆盖）；冲突时云端新不静默覆盖，弹确认二选一。 */\n"
end_marker = "\n\n/* 云存档启动：恢复会话与开关状态"
s = html.index(start_marker) + len(start_marker)
e = html.index(end_marker, s)
old = html[s:e]
assert old != cloud_src, '拼入区已是最新，无需同步'
assert 'twinCloudSetEnabled' in cloud_src, 'sandbox 源码异常'
html = html[:s] + cloud_src + html[e:]
assert html[s:s + len(cloud_src)] == cloud_src, '同步后校验失败'
with io.open(PROTO, 'w', encoding='utf-8') as f:
    f.write(html)
print(f'OK: 同步 save-cloud.js 进 twin.html（拼入区 {len(old)} -> {len(cloud_src)} 字符）')
