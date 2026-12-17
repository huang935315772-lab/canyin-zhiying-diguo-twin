# 测试运行记录

## 2026-12-11（twin v2.3 全量测试，测试组）

- 任务：v2.3 本批完整测试（城市总览多城真实数据 + 危机二期）。未改业务代码，未碰 twin.html，未碰封存手游仓库。
- `./test-all.sh`（退出码 0，耗时约 437s）：Vitest **986 通过 / 0 失败 / 1 预期失败（60 个文件）**；fast-check 属性测试随 Vitest 全部通过（bank/dish/credit/competition/customer/citystats/twinsave 等各文件内含 fc.property）；Playwright 冒烟 **15/15**，全程零 pageerror、零 console error。注：冒烟跑的是 `ui-framework/prototype/twin.html`（可能滞后数个版本），twin-repo/twin.html 的浏览器实测待集成组拼版后另做。
- 本批新增测试（任务书指定 5 个文件，共 67 项，全部通过）：`citystats-multicity.test.js` **14/14**、`citystats.test.js` **20/20**、`v23-crisis-phase2.test.js` **15/15**、`v22-crisis-entry.test.js` **10/10**、`v15-crisis.test.js` **8/8**。
- 关键行为独立复核（`/tmp/v23-verify.mjs`，不走 Vitest，沙箱直调）：**35/35 通过**——切深圳/成都后 `cityPanelValues` 返回对应城市数据、缺失项（mktDay/stores/share 等）为 null，切回广州恢复（pop 18978000、stores 188988、区县 tianhe,yuexiu,haizhu,baiyun,panyu）；声明反噬（声明在先 + 结论证实有问题 → backlash=true、热度 +20、已落冲击 −3.24→−6.48 加倍；无声明不反噬）；credit 落账（4 级结案落一笔公共记录 kind=食安处罚、level=不良、amount=罚款，只落一次）；股价冲击（公司未上市走不到，无 shareShock；已上市但资本口未接时占位记档 l3=−4%、shareShockPending=true、applied=false）；抹黑反制（索赔金额在 spend×1.5–×2 区间，对手 cash 实扣、玩家实收、只索赔一次）；查证种子确定性（同号苗头同结论，读档后不变）。
- 发现的问题：无。本批回归 0；既有抖动 0（本次全量 sim-perf 墙钟预算通过，未出现 v2.2 记录的共享 VM 抢占抖动）；测试本身问题 0，无需修测试。
- 结论：达到可拼版标准。待集成组：同步 twin 仓库内 `sandbox/` 镜像后拼版；浏览器实测（切城后面板换数、危机二期入口）在 twin-repo/twin.html 上另做。

## 2026-12-11（twin v2.3 城市总览多城真实数据，代码开发组）

- 只改 `sandbox/`：`citystats.js`（并入深圳/成都真实数据、全部派生函数按城市参数化）、`citypanel-render.js`（缺失项显示「暂无」、面板标题与出处随城市切换）、`store.js`（`GAME.sel` 加 `currentCity()` 读口与各城市代理的可选 city 参数）；未碰 `twin.html`、未碰 `crisis/`、未碰封存手游仓库。
- 草稿 `citystats-sz-cd-draft.js` 已并入后删除（每项来源注释保留在 citystats.js 内）；草稿末尾附录的「危机二期接口核对结果」与城市数据无关，原样移出到 `sandbox/crisis-interface-check-2026-12-11.md`，供危机二期组参考。
- 新测试 `npx vitest run tests/unit/citystats-multicity.test.js tests/unit/citystats.test.js`：**34/34 通过**（新文件 14、旧文件 20）。新测试覆盖：深/成各字段与草稿来源数一致、6 项缺失全部 null、广州值与改前一致、派生指标按各城基数与增速、区县条 5 区全 null 只列我们门店、落点关键词映射与福田就近（0.12 度外不认）、切城换数/切回恢复、份额历史按城分开记、渲染层「暂无」与广州出处文案只在广州出现、画布无基数不画编造的热力/曲线。
- 全量 `npx vitest run`：**971 通过 / 0 失败 / 1 预期失败（59 个文件，耗时约 317s）**。
- 待集成组：同步 twin 仓库内 `sandbox/` 镜像后拼版（本任务不碰 twin.html）；浏览器实测（切城后面板换数）待拼版后由测试组/集成组在 twin-repo/twin.html 上验证。
- 文案自查：新增界面文案只写游戏世界里的事（「暂无」「暂无可信来源」「暂无全年餐饮收入数据」等）；「一线城市/新一线城市」城市名片副标题为公开榜单称谓（成都见第一财经·新一线城市研究所 2024 榜单），无架构术语进界面。

## 2026-12-11（twin v2.2 性能预算专项，性能工人）

- 任务：v2.1 已知问题「68 店快进约 0.36 秒，0.15 秒目标未达」——拿数据裁决，不是凭感觉。只在 `sandbox/` 工作，未碰 twin.html / twin 仓库。
- 测量脚本 `bench-v22-perf.mjs`（三档口径，68 店总量、种子 42、预热 1 天后测第 2 天、每档 11 个新鲜世界取中位数/分布，另记订单/营收等稳定操作计数）：lean（sim.js 单文件 + 空 EMP/DEPT + V1 回退）、bench（sim.js + 188 员工/13 部门 + V1 回退，bench-sim.mjs 同构）、full（GAME 全栈：8 家详细店 + 60 家聚合店，cust2 + emp3 + delivery + ledger 全加载，新夹具 `tests/unit/sim2-shadow.js` 的 `createFull68World()`）。机器：共享 VM（1.5 核份额，Node v24.22.1，AMD EPYC），绝对毫秒只在同机同脚本内可比。
- 实测（安静窗口，loadavg ~1.0）：lean 68 店中位数 **130.6ms**（127–160）、benchFB 68 店 **135.2ms**（133–180）、**全栈 68 店优化前 984.2ms（827–1122）、优化后 630.6–688.9ms（A/B 三跑：956→689→631，中位数 −30%）**。0.36 秒在任何一档都复现不了（最接近的是 3 详细店夹具世界优化后 232ms）；0.15 秒目标只对 lean/bench 世界成立，全栈永远达不到，已废止，见 `PERF-BUDGET-V22.md`。
- 顺带发现：`bench-sim.mjs` 在阶段 5 整切后测的是零客流空转（无 cust2 又无回退开关时 `_custTick` 到店恒为 0，68 店订单 0、营收 ¥0，中位数约 52ms）；已修（无 cust2 时置 `SIM_V1_FALLBACK=true`），`bench-baseline.json` / `bench-cust2.json` 已重生成（68 店：sim-only 146.7ms；cust2 版 68 家全详细店 2256ms——成本随详细店数走，不随总店数走）。
- 热点（全栈 1 天，函数计时包装 + CPU 采样双向验证）：`cust2DemandSlice` 占 61.5%（每切片每商圈重建候选集 + 逐人选店 Gumbel 循环 + 逐人 Tier B 事件），`_custTick` 占 30.7%（逐客状态机 + emp3 派单/出餐约 6%），日界 5.3%、结算 0.6%。其下三处重复计算：`dishState()` 每天 83,260 次、`expectedTraffic()` 35,620 次、`EVLOG.prune()` 全表扫描 1,162 次。
- 四项优化（只动性能热点，不改玩法逻辑与数值口径；优化前后订单 14306、营收 ¥472,098 逐位一致）：① `sim.js` expectedTraffic 的 menuVer 直读字段，不走 `dishState()`；② `dish/dishes.js` dishMenuFactor 本地一次建表，不再每菜调 `dishById`（后者每次调 `dishState()`）；③ `customer/customers.js` custBrandRep 按（客层，日，菜单版本，总店数，明细店数，各店口碑/调价/座位/健康指纹）缓存——GAME.version() 不能进键（LEDGER.post 每笔现金都 bump，初版因此零命中，已修）；④ `ledger.js` EVLOG.record 的 prune 节流（当日变化 / 入账条目已过期 / 新增超 2000 条时才全扫，显式 prune 不受影响）。优化后调用次数：dishState 83,260→7,384、expectedTraffic 35,620→100、prune 1,162→1。
- 回归进常驻套件：`tests/unit/sim-perf.test.js` 新增全栈预算用例（世界形态锚点 8 详细 + 60 聚合、第 215 天订单 14306 / 营收 ¥472,098，墙钟 ≤1200ms，预热后 5 次中位数、失败重测 1 次取较小者）；lean 预算 150/550ms 不变，文件头注释已按三档口径重写。`npx vitest run tests/unit/sim-perf.test.js`：**11/11 通过**（lean 68 店 136.4ms、200 店 398.8ms、全栈 591.0ms）。
- 全量 `npx vitest run`：**956 通过 / 0 失败 / 1 预期失败（58 个文件，耗时约 293s）**。另注：本轮测量期间另一工人的全量曾因本脚本占 CPU 而出现 sim-perf 200 店预算失败（TEST-RUN 上条），属共享 VM 抢占抖动，非回归；抖动幅度实测 lean 131→380ms（2.9×）、全栈 631→979ms（1.55×），故全栈阈值取 1200ms（典型值 1.8×、极端值 1.2×）+ 重测去抖。
- 遗留：全栈剩余成本主要是顾客 Agent 模型本身（逐人选店、逐客推进、逐人事件），再往下压须改模型（如降事件量、降选店粒度），超出本次专项范围；夹具每店 staff=10（80 名岗位个体），实机 138 人，emp3 侧实测值略乐观，影响约数十毫秒，不改裁决。

## 2026-12-11（twin v2.2 危机事件操作入口，代码开发组）

- 只改 `sandbox/crisis/crisis.js`（+ 新测试 `tests/unit/v22-crisis-entry.test.js` + `sandbox/crisis/CRISIS-SPLICE.md` P8–P11）；未碰任何共享文件（store.js / save.js / cross.js / wb.js / sim.js 等）。
- 新测试 `npx vitest run tests/unit/v22-crisis-entry.test.js`：**10/10 通过**（追责线结论 2 天产出与只追一次、防复发权重减半与红线仍必亮、详情缺口与追责按钮、顶栏 3 级优先/苗头回退/无事 null、结案小结分层对账家庭层最重、总览与工作台详情按钮、v2.1 老档补齐、format 仍为 1）。
- 回归：`v15-crisis.test.js` **8/8**，`v15-crisis.selfcheck.mjs` **34/34**（含 A 剧本两次重跑逐字段一致；学生层 −4.68 为浮点取整结果，与期望公式同值）。
- 全量 `npx vitest run`：**954 通过 / 1 失败 / 1 预期失败（58 个文件，耗时约 593s）**。唯一失败是 `sim-perf.test.js` 200 店快进 1 天墙钟预算（<550ms）：该文件只加载 sim.js + ledger.js，从不加载 crisis.js，与本轮改动无关；且本次全量运行时另一工人的 `bench-v22-perf.mjs` 正占 80% CPU（共享 1.5 核 VM 抢占会让中位数膨胀 2 倍以上，见该文件头注释），属已知 v2.1 遗留性能预算口径问题（下一版专项重定预算口径），未放宽预算。
- 文案自查：新渲染文案逐条读过，只写店里事/还剩几天/多少钱/谁在处理；「权重」「系数」「质量分」「热度」只出现在代码注释与参数说明里，未进界面字符串。

## 2026-12-10/11（twin v2.0 发布前全量回归 + 浏览器实测，测试组）

- 版本号仍 v1.9（发布组稍后改）；拼版已含 emp3、emp3-ui、18:00 总部动态钩子；`build-twin.mjs --check` 报 `[ok] twin.html is in sync`；工作区 sandbox 与 twin 仓库镜像逐文件 diff 无差异。
- `./test-all.sh`：Vitest **873 通过 / 0 失败 / 1 预期失败（55 个文件，耗时约 302s）** + Playwright 冒烟 **15/15**，退出码 0。单跑确认：sim2-stage3.test.js 31/31、emp3-invariants.test.js 22/22、sim-perf.test.js 10/10（墙钟预算本次通过）、sim2-stage2.test.js 31/31、cust2-lunch-feed.test.js 3/3。
- 浏览器实测（twin-repo/twin.html，8896 自起 rangeserver + 8897 瓦片）：新脚本 `tests/e2e/v20-verify.mjs` **30/30 通过**，全程零 pageerror、console error 仅已知 cityreal 三条（winlights/mallglow/cars-glow，已过滤计数）。EMP3-SPLICE §4 六条按实机口径验证：EMP3_READY=true、emp3Ensure 为函数、cookMinFor({skill:70,fatigue:0},1)=7、疲劳 80 时 11.5（疲劳拖慢出餐）、GAME.sel.emp3Count()=138（8 家店 staff 之和 9/28/15/24/7/16/13/26，逐店与 data.js 一致）、emp3AvgFatigue()=32、EMP3UI 就绪。注：§4 原文的“30（3 家详细店 × 10 人）”是单元测试沙箱口径，实机为 138；GAME.sel.emp3* 是按店取数的函数（store.js:214-217），须调用，裸读为函数对象——初版脚本误读导致 9 项误报，已修正，游戏本身无问题。
- 存档：twinSaveNow() 保存成功（758,333 字节，format 1，gameVersion v1.9），刷新读档天数一致、emp3 138 人；模拟 v1.9 老档（删 game.sim2.emp3 后读入）懒种子补齐 138 人、8 家店，不丢档。
- 18:00 总部动态：自然经营首日即产生 5 条升级，动态行「运营管理中心 · 行无疆·上海2店 店长请区域经理来店里看看（18:02）」在人才管理 → 企业生态「企业实时动态」卡肉眼可见（另有上海1店一行）。店长计划当日 9 个（进行中 1 个「把后三单派给手最快的厨师」，今日完成 6 个）；疲劳轮休：最高疲劳 100、轮休 7 人次、在做菜 10 人。
- 门店详情「今天后厨」卡（行无疆·上海1店）：后厨现在 3 位厨师在做菜、做菜均值 12.8 分钟、等出餐均值（clean run）20 分钟、超 16 分钟 36 单、岗位行 9 人（厨师 03「今天做了 87 单，手有点慢了」）、店长行「现在在忙：把后三单派给手最快的厨师；刚才忙完：清点积压订单」。副标题「行无疆·上海1店 · 单店经营档案」干净（标题栏固定为「门店管理」，店名在副标题，旧版行为）。
- 地图验收 `tests/e2e/map-v19.mjs`：**23/23 通过**，零 pageerror、零 console error。公交：广州视野内 12,018 站（画出 420，上限）、深圳 334 站（=画出 334 ≤420）、成都 873 站（画出 420），三城站数互不相同；三城切换、图钉坐标、全国图、快速连续切城均通过。
- 文案巡检：后厨卡 14 处新增文案 + 升级动态句 + 店长步骤 9 句逐条读过，无架构术语、无功能/流程清单式副标题、无「模型口径」「内部模型」「指挥中心」「工作台皮肤」；「技能」「疲劳」「效用」「目标」「Agent」等词只在代码注释里。店长步骤句均为游戏世界语言（查看后厨排班/叫回休息的厨师/清点积压订单等）。
- 截图：`~/workspace/v20-shots/01-main.png`（主界面）、`02-kitchen.png`（后厨卡）、`03-feed.png`（总部动态升级行）。
- 探针脚本（一次性，留存备查）：`tests/e2e/v20-fulfil-probe.mjs`、`v20-reload-probe.mjs`、`v20-traffic-probe.mjs`、`v20-staged-probe.mjs`、`v20-rng-probe.mjs`、`v20-timing-probe.mjs`、`v20-zone-probe.mjs`、`v20-chef-probe.mjs`、`v20-kitchen-shot.mjs`。

## 本轮发现的问题（未修，等主 agent 裁决）

1. **读档吹胀出餐等待 + 僵尸厨师（真 bug，v2.0 回归风险）**：确定性模拟（种子固定）对照——clean 直推 18:00：上海1店 fulfil 均值 20.5 分钟、慢单 37、等走流失 0、完成 204 单；11:00 存档读档后再推到 18:00：fulfil 均值 115 分钟、慢单 92、等走流失 13、完成仅 119 单；两次读档的 v20 实测为 150.9 分钟、慢单 72。机制已定位：① 读档恢复顺序——`twinSaveRestorePayload` 先把 `game.sim2` 写回（含当日 dayStats），随后 `_saveRestoreSim` 调 `SIM.reset()` → `emp3ResetRuntime()`（employee/emp3.js:213）把 `dayStats`/`revHist`/进行中计划/升级队列全清，当日后厨统计被洗掉（读档后即刻 cookN=0）；② 厨师状态随存档恢复（state='cooking'、activeOrders=2），但在途顾客/订单对象是纯运行时（SIM.flows 从不进存档），读档后无人完成这些单——实测上海1店厨师 01（emp3_1_chef01）11:00→18:00 做了 0 单、疲劳冻结在 33、activeOrders 卡在 2，永久占一个厨师位（其余厨师同期做 48–74 单）。影响：任何一次中午读档（刷新、换端读档）都会让当值厨师部分僵死、当日出餐等待数倍放大并丢客。修法方向（需裁决）：读档时把无对应在途单的厨师 activeOrders 清零并置 idle；`emp3ResetRuntime` 在读档路径上不洗 dayStats（或调整恢复顺序）；另注意进行中计划与升级队列同样被洗（18:00 钩子读不到上午的升级）。
2. **8 家详细店只有 3 家能接到分流顾客（stage-2 既有设计问题，v2.0 功能面受限）**：11:00/13:00/18:00 三时点快照——只有上海1店、北京1店、上海2店的 staged 顾客数增长，其余 5 家（广州1/深圳1/杭州1/北京2/广州2）计数全天冻结（到店 22–39、结账 12–21 全是启动追赶期的聚合计数）。原因：① 商圈按类型分组（交通枢纽/大学城/写字楼区域/居民区）跨城市，商圈中心是固定真实坐标点；自家店距中心 400–1900 公里，效用里 −0.8/公里的距离项达 −300～−1500，Gumbel 噪声（量级 1）无法翻盘——同一商圈内距中心最近的一家赢走全部；② 写字楼区域（广州1/杭州1）则被对手赢走全部（对手距自家店 ≤2 公里才入选，效用接近 0）。另：启动追赶（`SIM.min > 420` 时 `SIM.tick` 补跑，twin.html:14633）在 cust2.js 加载前执行，CUST2_READY 尚为 undefined，7:00–10:47 全走旧聚合/旗舰回退路径——5 家店上午的数字即由此来。后果：后厨卡、店长计划、升级动态只在 3 家店真实发生，其余 5 家店后厨卡恒为“0 位厨师在做菜”、无均值、无计划、无升级。这是口径/设计问题，不擅自改。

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
