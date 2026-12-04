# 测试运行记录

## 2026-12-04（v1.1 PC 端全套验收，工人 E）

- 原型 twin.html 722,769 → 724,457 字节（md5 8daf273b5f24c96ffe6ba433ed703509）；`sandbox/sim.js`、`save.js` 与 twin.html 内副本同步改。
- `./test-all.sh`：Vitest **217/218** + 冒烟 **15/15**。唯一失败是 sim-perf 墙钟预算（68 店快进 1 天中位数 195–267ms > 100ms）：同机同脚本 A/B 对照证明不是 v1.1 回归——v1.0 sim.js 同测 194–371ms，v1.1 为 194–324ms（68 店两轮：279 vs 299、324 vs 371，v1.1 持平或更快）；Dec-2 优化值 94ms 是空闲机测的，当前共享 VM 常年负载 4–6（另一工人的 Chromium swiftshader GPU 进程持续占 73% CPU），墙钟数整体膨胀约 3 倍。未放宽预算，机器空闲时重跑 `./test-all.sh` 即可复核。
- sim-twin：功能项 **23/23 全过**（午夜结算现金分毫不差、30 天发薪 1 次、流失 1 次、perf 90 提名/87 不提名、青菜采购申请等），两次重跑均卡在截图/表格等待超时（`page.screenshot` 60s、`waitForFunction` 30s），属高负载下 Playwright 超时；门店总览表单独复核 8 行真实数据、零 pageerror。任务清单称 26 项，脚本实际注册 24 项检查（含异常项），23 项功能检查 + 3 项收尾检查（表格/零 pageerror/零 console error）未及跑完。
- v1-verify：**27/27 通过**（借 ¥890,000、日息 ¥94、利息对账精确；老存档格式 1 可读）。初跑 25/27：两处现金检查是测试竞态（时钟 1× 实时跑，取 A 与点保存之间签收一单配送即漂移 +141；刷新后 12s 等待再漂 +72），存档本身分毫不差——停表复核保存与读档现金 3 次全等（270390 → 270390），刷新后漂移系启动窗口签收单。修法：测试在取 A 前停表，读档校验改用存档现金 + 启动窗口配送台账净额对账（`tests/e2e/v1-verify.mjs`）；另把 5 处 v1.0 版本断言更新为 v1.1（存档格式仍为 1）。
- city-panel：**31/31**；delivery-map：**26/26**；delivery-verify：功能 **10/10**（仅末尾截图 60s 超时）；delivery-center：功能 **7/7**（仅末尾截图 30s 超时）。
- sim 重点验收（5 断言点，Node 沙箱 + 浏览器）：(a) 30 天现金对账分毫不差（Δ=62,103 = 结算利润 −22,410 + 配送台账 84,513，逐日 30 天全对）；(b) 核发防重通过（第二次拒绝、现金不动）；(c) 税务单跨月 1 张 VAT、跨季 1 张 CIT、金额 = calcTax 重算、滞纳金公式非零验证 500/100500、盈利月手算核对 53831/3230/3747 全中、刷新后税单不丢失（浏览器真刷新亦验证）；(d) sim-twin 旧规则回归见上；(e) 三种快进 1 天快照完全一致（现金 285,215、订单 3007、营收 99,231）。
- 性能对照（bench-sim.mjs，同机 A/B）：8/68/200/500 店快进 1 天 v1.1 为 194/279/451/1494ms，v1.0 为 195/299/901/2128ms——v1.1 不慢于 v1.0；Dec-2 优化值 99/94/234/544ms 是空闲机测的，勿当通过线。首屏：v1.1 首瓦片 5.7s、地图 canvas 0.89s、12s 内瓦片请求 14；v1.0 为 9.6s、3.7s、25（68MB 广州地图同一份数据，负载波动大，仅供参考）。
- PC 回归对照：主界面/总部总览/配送面板与 fea5929 截图逐对看过，结构一致（14 大中心同部门/编制/预算、配送三页签同 KPI 卡），差异仅实时数据（现金、今日营收/单量）与瞬时 toast/弹窗。截图在 `~/workspace/workerE-logs/shots/`（v11/v10-fea5929 各 3 张）。

## 本轮修掉的问题

1. **核发无月度防重（sim.js `disbursePayroll`）**：`lastDisburseDay` 只写不读，同一月点两次重复扣现金。改法：读 `lastDisburseDay`，与当日同自然月（`SIM._taxYm().ym`）即拒绝 `{ ok:false, already:true }`；按钮提示遇无 `need` 时不再拼 `¥NaN`（twin.html 渲染处）。
2. **员工存款双算（life.js 月循环 + `disbursePayroll`）**：月循环发薪日记 `netPay − 消费`、核发又加 `netPay`，同一月存款多记一份。改法：以 life.js 月循环为准，核发不再动 `e.deposit`，只负责企业侧现金支出（totalCost）与台账；已补单测。
3. **税务/五险一金状态不进存档（save.js `_saveSimSnapshot`/`_saveRestoreSim`）**：刷新后 `pendingReturns`、累计额、`lastDisburseDay` 全丢。改法：快照加 `tax`/`benefits` 整体克隆，恢复时有则写回、无则保留默认值（老存档 v1.0 无此字段）；`TWIN_SAVE_FORMAT` 仍为 1；已补单测（含老存档恢复）。
4. **`SIM.reset()` 丢 `_perf` 计时字段致 `SIM.stats()` 抛错（sim.js:796）**：reset 把 `_perf` 写回 `{ deptScanned, deptSkipped }`，`ticks/totalMs/maxTickMs/lastTickMs` 变 undefined，`fastForwardAsync` 完成时调 `stats()` 抛 `TypeError`（Node 实测复现）。改法：reset 恢复完整 `_perf` 结构；twin.html 同步。
5. **快进步长不无关（sim.js `_advance`/`_flowAll`）**：60 分钟 chunk 先把 `SIM.min` 跳到 chunk 末尾再跑 12 个 5 分钟切片，12 片全用末尾小时的客流曲线，`tick(1440)` 与 288×`tick(5)` 跑同一天营收差 6.25%（现金 281,558 vs 284,585）。改法：每个切片用起始分钟所在小时（`SIM.min − _flowAcc` 推导，不引新状态），`_flowAll` 接受可选 `sliceHour` 参数。修后三种快进（tick(1440)/288×tick(5)/fastForwardAsync）快照完全一致。另把过期的 v1.0 版本断言更新为 v1.1（`save.test.js` 5 处 + `v1-verify.mjs` 2 处）；`v1-verify.mjs` 的两处现金竞态见上。新增回归单测 3 项（`save.test.js` 末尾）。
- 未动：game-repo（V23 封存）、twin-repo、mobile.html / mobile-sections.js / mobile-shell.js、twin 仓库根目录 index.html；待定问题一律不动（晨间开场重复代码、费用口径、复购率、P&L 损益不平、晋升门槛 ≥88、cityreal.js:876 星火残留、标题「指挥中心」残留）。
- 验收脚本与日志：`~/workspace/workerE-logs/`（sim-accept-node 各分项、test-all-2、v1b、retry-*、regress.json、shots/）；沙箱内临时脚本已清理。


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
