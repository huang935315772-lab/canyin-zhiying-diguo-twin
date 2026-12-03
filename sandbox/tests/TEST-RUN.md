# 测试运行记录

## 2026-12-03（手机端 mobile.html 新建，twin v1.0 横屏入口）

- 新增：`ui-framework/prototype/mobile.html`（只做横屏：左窄图标栏 + 地图主界面 + 右侧可收起信息面板 + 底部数据条；弹层从右侧滑出）+ `sandbox/tests/e2e/mobile-verify.mjs`（五屏全通、本地存档读写、PC 开店→同一浏览器手机端看到同一家店；全部用 `page.touchscreen.tap` 真实触屏点按，滑动用 CDP 真实触摸事件）；`prototype/sandbox` 为指向 `../../sandbox` 的开发用符号链接（仅原型目录有，twin 仓库根目录自带真实 sandbox/，mobile.html 用同样的 `sandbox/xxx.js` 相对路径）。
- mobile-verify：**30/30 通过**，零 pageerror、零 console error（cityreal 图层噪音按整类过滤，见脚本注释）；横屏 844×390 与 932×430、竖屏只测横屏提示。截图：`ui-framework/desktop-shots/94-mobile-{home,map,stores,hq,me,portrait}.png`。
- 存档双向验证：手机端写 `twin_save_v1`（format=1，档案店 8 家）→ 电脑端开店（`行无疆·手机验证店`，门店 68→69 家、档案 8→9 家）保存 → 手机端看到同一家店 → 手机端保存 → 电脑端读到同一家店。
- `./test-all.sh`：Vitest **214/215**（唯一失败是 sim-perf 墙钟预算 180ms > 100ms，与云存档工人同日记录的基线一致，属共享 VM 负载波动；本次未动任何 sandbox 源码）+ 冒烟 **15/15**。
- 文案巡检：可见文案 grep 无禁令词（架构/模型/引擎类一律无；“地图加载中”指等地图数据，不涉及系统怎么算）。

## 2026-12-03（twin 云存档 v1.0 接入 Supabase）

- 新增：`sandbox/save-cloud.js`（Supabase 同步层，fetch 直调 REST，不用 SDK）+ `tests/unit/save-cloud.test.js`（14 项）+ `tests/e2e/cloud-sync-verify.mjs`（双上下文 A/B 端验证）+ `splice-save-cloud.py` / `sync-save-cloud.py`；原型 twin.html 637,636 → 672,821 字节（只改设置页云开关一行与拼入区，其余不动）
- Vitest：**214/215 通过**（基线 201 + 新增 14 全过；唯一失败是 sim-perf 墙钟预算：68 家店快进 1 天实测 293ms > 100ms。sim-perf 只加载 sim.js，本次没动 sim.js；单进程 `node bench-sim.mjs` 同测 292.8ms，今早基线 8 家店 91ms → 同测 185ms，属共享 VM 负载波动，测试文件自身也注明墙钟随并行负载波动、以 bench-sim 为准。未动 bench 预算。附带：跑 bench-sim.mjs 时按其既有行为重写了 `bench-baseline.json`，新值为当前负载下的实测值）
- 冒烟：**15/15 通过**；sim-twin：**26/26 通过**；v1-verify：**27/27 通过**；全程零 pageerror（只剩已知无害的 maplibre 图层噪音 3–6 条，已过滤）
- 设置页截图对照：`ui-framework/desktop-shots/89-settings-before-cloud.png`（拼入前：开关假开）/ `90-settings-after-cloud.png`（拼入后：开关真实关闭、副标题“已关闭，仅本地”、下方登录框）
- 云端实测受阻（见下“修掉的问题”第 2 条）：`cloud-sync-verify.mjs` 因项目邮箱限流 BLOCKED，未跑通 A→B 全程；单元测试（fetch 桩）14/14 覆盖了上传行结构、冲突接受/拒绝、自动同步不弹窗、就地恢复等全部逻辑分支

## 本轮修掉的问题

1. **未登录点云开关会假开**：初版 `twinCloudSetEnabled(true)` 先写开关状态再查登录，导致未登录时开关显示开、实际没同步。改法：未登录直接返回 `{ needLogin: true }`，不写状态；已补单测回归。设置页实测：未登录点开关保持关闭。
2. **Supabase 项目邮箱限流，真实 A→B 同步暂未跑通**：三次注册（11:0x、11:12、11:26 UTC）均返回 429 `over_email_send_rate_limit`；匿名登录已确认关闭（`anonymous_provider_disabled`）；邮箱确认开启中。无 session 就调不了带 RLS 的 game_saves 写接口。已验证到的真实项目行为：匿名读整表返回 `[]`、匿名写返回 401 `new row violates row-level security policy`。e2e 脚本已写好并会明确报 BLOCKED 退出 1，限流恢复后（约整点后）直接重跑即可；或用用户自己的邮箱在游戏里点登录链接验证。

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
