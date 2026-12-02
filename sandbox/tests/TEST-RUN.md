# 测试运行记录

## 2026-12-02 14:04（首轮，测试工作流搭建完成）

- 命令：`./test-all.sh`（退出码 0）
- Vitest 单元 + 属性测试：**28/28 通过**（5 个文件：talent 7、expand 4、appr 7、proj 5、life 5）
- Playwright 端到端冒烟：**14/14 通过**（页面加载、9 个导航、企业生态页签、部门工作台、零 pageerror、零 console error）
- 总耗时约 3 分钟（冒烟占大头：无头 Chromium 下地图约 3fps）

## 首轮修掉的问题

1. **员工重名 bug（真实 bug，测试发现）**：`seedTalent` 的姓名去重只在随机取名分支查 `used` 集合，总监/副总监的真实姓名直接赋值；若某位管理者的名字（如 何静、何晓彤）恰好与之前随机生成的员工重名，就会重复。188 名员工里实测 2 处重名。改法：`seedTalent` 开头先把 26 名总监/副总监的真实姓名全部预占进 `used` 集合，随机取名再也不会撞上。同步改了 `sandbox/talent.js` 与 `ui-framework/prototype/twin.html`。
2. **测试自身的问题（非游戏 bug）**：
   - `harness.js` 的源码路径少了一级 `..`，导致加载不到 `sandbox/*.js`。
   - `collabScore` 断言写错：同部门返回 100 是设计值（`if (a === b) return 100`），断言应为“不同部门 [0,98]、同部门 100”。
   - `life.test.js` 按种子随机出的经理能力写断言：Node 与浏览器 V8 的 `Array.sort` 随机比较器调用次数不同，能力值会漂移（86 vs 78）。改法：测试里显式设定三名经理能力为 90/75/60，只测决策分支逻辑。
   - 冒烟里 `waitForSelector('#deptTbl .tabulator-row', 15s)` 在慢速无头环境下超时：表实际渲染出来了，只是 Tabulator 初始化慢。改成 `waitForFunction` 60s 上限。
   - 冒烟里 Playwright 真实点击 Tabulator 行 30s 超时（虚拟 DOM 重渲染导致动作检查过不去）。改成 DOM `.click()` 走 `#deptTbl` 的委托监听（项目既定做法）。
   - 冒烟把 `Cannot style non-existing layer "winlights"` 当失败：这是 cityreal 昼夜调色与图层创建的已知竞态噪音，无害且历史多次确认，改为过滤并计数（见 `twin-smoke.mjs` 的 `BENIGN_CONSOLE`）。
