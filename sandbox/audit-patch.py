import re
p = '/home/hatch/workspace/game-dev/sandbox/audit-sweep.mjs'
s = open(p).read()

# 1) textContent 代替 innerText（state / panelInventory / appr probe）
s = s.replace("const txt = body? body.innerText: '';", "const txt = body? body.textContent: '';")
s = s.replace("const txt = body.innerText || '';", "const txt = body.textContent || '';")
s = s.replace("const txt = body? body.innerText: '';", "const txt = body? body.textContent: '';")

# 2) sweepPanelButtons -> 批量版
start = s.index("async function sweepPanelButtons(ctx, maxButtons = 100) {")
end = s.index("async function sweepWorkbench(deptName) {")
new_fn = open('/home/hatch/workspace/game-dev/sandbox/audit-batch-fn.txt').read()
s = s[:start] + new_fn + s[end:]

# 3) sweepWorkbench 接受 onlyNavs
s = s.replace("async function sweepWorkbench(deptName) {",
              "async function sweepWorkbench(deptName, onlyNavs) {", 1)
lines = s.split('\n')
for i, ln in enumerate(lines):
    if '内部导航(' in ln and 'navs.items.join' in ln:
        lines.insert(i, "if (onlyNavs) navs.items = navs.items.filter(n => onlyNavs.includes(n));")
        break
s = '\n'.join(lines)

# 4) hq 循环：CEO 全扫，其余抽查 home+招聘/项目/审批
old_loop = """const ok = await openDeptRow(d);
if (!ok) { console.log(' 行未找到'); continue;}
await sweepWorkbench(d);
markDone('hq:' + d);"""
assert old_loop in s, "hq loop not found"
new_loop = """const ok = await openDeptRow(d);
if (!ok) { console.log(' 行未找到'); continue;}
const full = ['CEO'].some(k => d.includes(k));
await sweepWorkbench(d, full ? null : ['部门工作台', '招聘配置', '项目管理', '审批管理']);
markDone('hq:' + d);"""
s = s.replace(old_loop, new_loop, 1)

# 5) finance 模式财务工作台全扫
s = s.replace("await sweepWorkbench('财务部')", "await sweepWorkbench('财务部', null)", 1)

open(p, 'w').write(s)
print("patched all ok")
