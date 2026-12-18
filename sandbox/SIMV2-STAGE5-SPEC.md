# SIM V2 阶段 5 · 切换与验收 + 回放 UI 实施规格（twin v2.1）

> 状态：规格稿（2026-12-11，系统组）。只做规格，不写业务代码、不拼版。
> 2026-12-11 补裁决（系统组）：回放现金口径改按真实日终现金（§3.1「日现金口径」、§7.4 R6/R6b/R6c、§9 裁决 9；§1.1 与 §3.4.1 只读清单随之加 `SIM.cashHistory` 一项）；其余小节不动。
> 依据：`SIMV2-DESIGN.md`（§2.2、§2.4、§4.2、§4.3、§7 阶段 5、§8 阶段 5 验收、
> §9、§10 拍板题 1/2/3/6）、`SIMV2-STAGE2-SPEC.md`、`SIMV2-STAGE3-SPEC.md`，
> 以及代码现状勘察（`sim.js` 2,120 行、`customer/cust2.js` 938 行、
> `customer/cust2-ui.js` 416 行、`employee/emp3.js` 1,297 行、
> `employee/emp3-ui.js` 385 行、`save.js` 794 行、`ledger.js` 305 行、
> `immersion.js`（进店视察源文件，`twin.html` 由它拼出）、
> `tests/unit/sim2-shadow.js`、`sim2-shadow.test.js`、`sim2-stage3.test.js`、
> `bench-sim.mjs`）。
> 线上基线：v2.0（commit `3e6d38e`，线上 md5 `66ca900e6666e059d70b83666ecbb1a1`）。
> 阶段 0+1+4 已在 v1.4 落地，阶段 2 在 v1.9 落地，阶段 3 在 v2.0 落地。
> 存档 `TWIN_SAVE_FORMAT` 仍为 1，不改格式；老存档（v2.0）读入须懒种子补齐，不得丢档。
> 本规格所有定案值由系统组按设计稿推荐值定（用户已授权往后 20 个版本由主 agent 决定），
> 代码组按此执行，不必再上报；与设计稿冲突处以本规格 §9「定案裁决」为准。

---

## 0. 一句话：本批做什么、不做什么

**做**：五件事。① 阶段 5 整切：影子双跑 7 日对账通过后，V1 固定规则生产路径退役、
只留一把显式回退开关；② 回放 UI：只读翻看过去 30 天（按日）/ 7 天（逐事件）；
③ 升级触发线调校：店长升级阈值从单值 1.0 改为分目标阈值（§4，全部 0.50，
但每目标的语义锚点不同）；④ `SIM.reset()` 洗当日统计修复（顾客侧，员工侧 v2.0
已修，本批补顾客侧）；⑤ 进店视察显示值口径统一（结算真相是顾客日统计，
视察改读同一口径）。

**不做**（见 §8）：城市总览 / 区县条切城后仍广州专属、成都公交覆盖薄（本批不动，
不要写进实现）；城市信号两套天气 RNG 统一；顾客长期记忆；聚合店逐客；
关键人物 AI；存档格式升级；Tier B 上云；扩展轻快照内容；改 `f.todayPaid` 语义
（只统一显示口径，不动模拟计数）。

**关键设计裁决（先读，再开工）**：

1. **「影子双跑」在本批没有可跑的 V1 生产引擎**。设计稿 §4.3 写的是开发期
   V2 影子模式与 V1 并行、V2 只算不写。但到 v2.0 为止，V1 主链在生产路径上
   事实上已经退役：`_flowStep` 的聚合计数分支只在 `CUST2_READY` 为假时才跑
   （`sim.js:1514` 守卫），`settleDay` 的公式兜底已删、`_consumeInventory`
   已换成事件扣料、发薪已是单据制——玩家侧跑的一直是 V2。本批的「影子双跑
   7 日」因此不是生产双引擎，而是**测试夹具里的 A/B 对账**（§2.2）：冻结的
   v2.0 构建与 v2.1 构建在同一批种子与同一操作序列下各跑 7 个游戏日，逐日
   对账日营收与现金，差异 <0.5% 才切。**不许为对账在生产里再建一套双引擎**，
   不许让两套到店逻辑在同一局里同时跑（§2.1 的互斥守卫就是防这个）。
2. **回放是「轻快照锚点 + Tier A 重演 + 日汇总投影」，不是完整世界复活**。
   `SIM2.snapshot()`（`ledger.js:126`）是轻快照：只记日终现金、贷款、门店数、
   员工数、`journalSeq`、`evlogSeq`、`seqNext`（约 50–80KB 口径），**不含**
   门店健康、库存、员工状态等业务明细。本批**不扩展快照内容**（体积预算
   不变）。回放日视图能给出的状态 = 日终现金（`endCash`，主取 `SIM.cashHistory`，§3.1 日现金口径）+
   各店当日汇总（`cust.daySummary` / `emp.daySummary` 的 Tier A 载荷）+
   当日结算汇总（`store.pay` 的 Tier A 载荷 + `journalDaily`）+ 当日事件流；
   给不出的（某店当日健康分、库存水位、某位厨师当时状态）**一律不展示、
   不编数**，只写「那天的记录里没有这一项」（§3.1 的可给 / 不给清单是硬约束）。
3. **升级阈值分目标设，但三个数碰巧都是 0.50**。三个目标的输入量纲不同
   （出餐分钟 / 流失率 / 积压比），阈值必须分目标写、各自带语义锚点
   （§4 表格），不许写成一个共用常数——以后调其中一个时不许牵连另外两个。
   数值上三个都是 0.50 是探测结果，不是偷懒：`keepCook` 0.50 是分布校准值，
   `cutLost` / `clearBacklog` 0.50 是语义锚点值（两者的自然经营输入恒为 0，
   没有分布可校准，§4.2 讲清为什么）。
4. **显示口径统一只动显示层，不动模拟计数**。`f.todayPaid` / `f.todayRev`
   在 CUST2 就绪路径下不含外卖（§6 根因），但 `dishDayTick` 的菜品归属
   （`dishes.js:725-730`）与 `citystats.js:166` 的城市展示都在读它；
   本批不改它的语义（改了就是改菜品归属口径，另立项）。进店视察与门店
   详情卡统一改读顾客日统计适配层（`CUST2UI.storeToday`），结算真相
   只有一个（§6.2）。
5. **`SIM.reset()` 的修复只补顾客侧，不动已修好的员工侧**。员工侧
   `keepEmp3DayStats` 是 v2.0 已落地的正确模式（`emp3.js:201` /
   `save.js:161`），本批照抄同一模式给顾客侧（`keepCust2DayStats`），
   不许「顺手重构」员工侧的接口名或 save.js 的恢复顺序。

---

## 1. 模块 / 文件清单

### 1.1 新增文件

| 文件 | 内容 | 备注 |
|---|---|---|
| `sandbox/replay/replay.js` | **回放投影层（只读）**。`REPLAY` 对外对象：`dayProjection(day)`（§3.1）、`dayEvents(day)`（§3.2）、`chain(seq)`（§3.3）、`windows()`（§3.6）；内部只读 `GAME.state.evlog` / `SIM2.tierB` / `sim2.snapshots` / `money.journalDaily` / `SIM2.balanceAt` / `SIM.cashHistory`（§3.1 日现金口径主取，2026-12-11 补裁决加第六样，只读）；**不调** `GAME.mut`、`LEDGER.post`、`SIM.tick`、`SIM.schedule`（§3.4 的只读铁律，测试 R7 抓） | 不直接往 `sim.js` / `immersion.js` 里堆大段；新逻辑全部进本文件。拼接时连同顶部常量块一起拼（AGENTS.md 规矩）。就绪旗 `REPLAY_READY`（`var`，仿 `CUST2_READY` 教训） |
| `sandbox/replay/replay-ui.js` | **回放界面层（只读渲染）**。`REPLAYUI` 对外对象：`openDay(day, storeId?)`、`dayHTML(proj)`、`eventsHTML(list)`、`chainHTML(chain)`、事件种 → 游戏文案映射表（§3.5）；入口接线函数（财务日汇总行、门店详情卡链接，§3.2） | 只做界面：读投影、拼 HTML 字符串，不算经营数、不写任何状态、不碰模拟。文案禁令见 §3.5；样式复用现有卡片（`miniCard glass` / `kvR`），不新增 CSS |
| `sandbox/replay/REPLAY-SPLICE.md` | 拼接说明：拼入顺序（`ledger.js` → `sim.js` → `replay.js` → `replay-ui.js`，在 `sim.js` 之后是因为投影读 `SIM2` 与 `SIM.day` 的运行时值，不依赖加载时序）、常量块范围、就绪旗位置、冒烟步骤 | 集成组按此执行；本规格不写拼接代码 |
| `sandbox/tests/unit/sim2-stage5.test.js` | 验收映射全部用例（§7 逐条对应，含整切对账、回放只读、阈值分布回归、reset 回归、视察口径） | 见 §7；命名与 `sim2-stage2/3.test.js` 对齐 |
| `sandbox/tests/unit/esc-probe.mjs` | 升级触发线探测脚本（已落地，2026-12-11）：种子 42/7/123 × 14 天逐小时采样，`node tests/unit/esc-probe.mjs [donor\|40]`；§4 的分布数字以它为准绳，改阈值先重跑它 | 探测脚本，不是测试用例，不进 Vitest；不拼进 twin.html |

### 1.2 修改文件（只改清单内的点，不动其余）

| 文件 | 改动点 | 禁止 |
|---|---|---|
| `sandbox/sim.js` | ① 新增 `var SIM_V1_FALLBACK = false`（§2.1，生产默认关）；② `_flowStep` 聚合分支与 `_custTick` 旧回退分支的守卫改为 `SIM_V1_FALLBACK === true && (typeof CUST2_READY === 'undefined' \|\| !CUST2_READY)`（§2.1）；③ `SIM.reset(opts)`：`cust2ResetRuntime` 改为透传 `opts.keepCust2DayStats`（§5）；④ `SIM.reset()` 注释同步（顾客缓冲清理分两路写清） | 不删 R1–R3 的旧分支代码（测试与回退要它）；不改 `SIM_V1_FALLBACK` 的默认值（生产恒 `false`，只许测试夹具与回退流程置 `true`）；不改 `expectedTraffic` 公式与缓存键；不改 `settleDay`；不改 `_emitPay` / `_payAgg`；不改 `f.todayPaid` / `f.todayRev` / `f.todayDeliv` 的累加语义（§6.4）；不改 `SIM.deptTick` / `_deptTickFromEvents` |
| `sandbox/ledger.js` | `sim2Ensure()`：补齐 `sim2.cutover` 缺省（`null`；v2.1 首次启动时由 save.js 写入 §2.4 形状，老档无此字段时补，不丢档）；不改 `LEDGER/EVLOG/SIM2` 其余语义 | 不改 journal 上限 4000、Tier A 30 天、Tier B 7 天 / 120,000 条、sidecar 键 `twin_evlog_v1`；不改 `SIM2.snapshot()` 的轻快照内容（§0 裁决 2）；不改 `SIM2.nextSeq` |
| `sandbox/save.js` | ① `_saveRestoreSim` 两处 `SIM.reset` 调用（`:161` 无快照路径、`:168` 有快照路径）补 `keepCust2DayStats: true`（与已有的 `keepEmp3DayStats: true` 并列，§5）；② 新增 `twin_save_v1_bak` 备份键：v2.1 首次启动检测到无 `cutover` 标记的旧档时，先把该档原文抄一份再写回（§2.4）；③ 启动路径写 `sim2.cutover = { v: '2.1', day }`（§2.4） | 不改 `TWIN_SAVE_FORMAT`（仍为 1）、不改 `twin_save_v1` 键、不把 Tier B 写进主存档；`:685` 新开局的 `SIM.reset()` 不带 keep 参数（新局全清是对的）；不改恢复顺序（`②j` 的 `sim2` 整体恢复仍在 `reset` 之前） |
| `sandbox/customer/cust2.js` | ① `cust2ResetRuntime(opts)`：`opts.keepDayStats` 时不洗 `dayStats` / `rivalCaptured` / `daySummaryDone` / `firstDemandSeq`（§5）；② `_cust2DayStat`：补 `paidByChannel: { dine: 0, deliv: 0, takeaway: 0 }` 缺省（老档条目补齐，§6）；③ `_cust2NotePaid(day, storeId, seg, amountC, channel)`：多记 `paidByChannel[channel]++`（§6） | 不改需求生成、选店效用、耐心、渠道占比、评价公式；不改 `cust.daySummary` 的 Tier A 载荷形状（只在 `payload` 里多带 `paidByChannel` 汇总，不改已有字段）；不改 Tier B 事件种 |
| `sandbox/customer/cust2-ui.js` | `cust2StoreToday`：输出多带 `rev`（`ds.revC`，无日统计时回退 `f.todayRev`）与 `byChannel`（`ds.paidByChannel`，未知时为 `null`，§6）；`paid` 口径不变（已有日统计时读 `Σ paidBySeg`） | 不改 `arrived` / `lost` / `waitAvgMin` / `reviewAvg` 的读口径；不改 `cust2StoreFlowHTML` 的卡片结构（只在结账行下多一行渠道拆分，§6.3） |
| `sandbox/employee/emp3.js` | 只改一处：顶部加 `EMP3_ESCALATE_U = { keepCook: 0.50, cutLost: 0.50, clearBacklog: 0.50 }`（§4），`emp3MgrTick` 的升级检查 `calc.utilities[gk] >= 1.0` 改为 `>= EMP3_ESCALATE_U[gk]`；`EMP3_ESCALATE_HOURS = 2` 与 `EMP3_ESCALATE_COOLDOWN_MIN = 1440` 一字不动 | 不改效用公式（`U(keepCook)` / `U(cutLost)` / `U(clearBacklog)` 的权重与分母一字不动）；不改计划步骤、改派单、轮休阈值（`EMP3_REST_AT = 70` 不动，`emp3-ui.js` 的 `EMP3UI_TIRED_FATIGUE = 70` 同步仍成立）；不改 `emp3ResetRuntime` / `emp3DayClose` |
| `sandbox/immersion.js` | `immStoreVisit`（`:891` 附近，`todayOrders/todayRev/todayArrived` 的取值）：CUST2 就绪时改读 `CUST2UI.storeToday(s)`（§6.3），`f.todayPaid` 只留作无日统计时的回退；`immStoreScene` 的 `todayDeliv` 改读 `byChannel.deliv`（无渠道拆分时为 `null`，界面写「—」不编数）；两处注释同步改（旧注释「今日客流按店拆分读 SIM.flowState」已过期） | 不改汇报句、三按钮后果、7 天表扬冷却、整改结算；不改 `hall` / `kitchen` 的实时读数（`queue/seated/toCook/cooking/ready` 仍读 `flowState`，那是实时状态不是结算数）；不动 `twin.html`（它是拼版产物，改源文件 `immersion.js`） |
| `sandbox/tests/unit/sim2-shadow.js` | 加 `shadowAB(days, seeds)`（§2.2 的 A/B 对账跑法：同一世界构造器、同一操作序列，跑两份构建——实现方式见 §2.2 末尾的夹具说明）与 `createReplayWorld(seed)`（在 `createEmp3World` 基础上再加载 `replay/replay.js` + `replay/replay-ui.js`，顺序同拼接顺序）；`shadowCheckLastSettle` 不改口径 | 不改影子对账口径本身；不把影子双跑做成生产双引擎 |
| `sandbox/tests/unit/sim2-stage3.test.js` | 只改 P4 用例的阈值字面（`cutLost` 连续 2 小时 `≥1.0` → `≥0.50`，注入的 `lostRate` 相应改为 5%，§4.4） | 不改其余用例；P4 以外的阈值字面不得出现 `1.0`（grep 自查） |

### 1.3 不碰的文件（写死，防顺手改）

`twin.html`（集成组拼版，系统组 / 代码组不直接改）、`store.js` 除 §1.2 外无改动
（`sim2` 字面量不加新顶层域；`cutover` 在 `sim2` 内，不另起 `GAME.state.cutover`）、
手机游戏仓库（V23 已封存）、`finance/` 十文件、`bank/`、`credit/`、`capital/`、
`dish/dishes.js`（只读，§6.4 的跟进另立项）、`competition/rivals.js`、
`citystats.js` 全文、`delivery.js` 全文、`life.js`、`talent.js`、
`customer/customers.js`（口碑域不动）、`kitchen/kitchen.js`。
`build-twin.mjs` 的 BLOCKS 清单改动归集成组（本批只在附 B 里写清注释修正，
系统组 / 代码组不改它）。

---

## 2. 阶段 5 整切

### 2.1 V1 固定规则退役清单（哪条退、哪条留，不留两套并行偷跑）

> 勘察结论先行：V1 主链的生产路径在 v2.0 之前已经逐段退役，本批退役的是
> 最后三段「旧到店 / 旧结算」分支。以下每条都给守卫条件与证据行号；
> 「退役」在本批 = 生产路径不再走它（显式开关默认关），不是删代码——
> 阶段 1 的测试世界（`createSim2World` 只加载 `ledger.js + sim.js`，无 cust2）
> 与回退流程还要它（§2.3）。

| # | V1 残留 | 位置 | 本批裁决 | 守卫条件（整切后） |
|---|---|---|---|---|
| R1 | `_flowStep` 聚合计数分支：按 `expectedTraffic × 曲线` 生成到店、按比例转移排队 / 入座 / 下单 / 出餐 / 结账（`_emitPay` 逐步汇总） | `sim.js:1517–1570`（`if (CUST2_READY) return _custTick` 之后的 else 分支） | **退役**。生产不再走它 | 仅当 `SIM_V1_FALLBACK === true && (typeof CUST2_READY === 'undefined' || !CUST2_READY)` 时可跑；否则 `_flowStep` 开头即进 `_custTick` |
| R2 | `_custTick` 旧旗舰店回退：到店用 `expectedTraffic × 曲线` 逐人生成（客层恒 `office`、渠道恒堂食、`cookMin = 8` 写死） | `sim.js:1647–1670`（注释「旧旗舰店回退」） | **退役**。生产不再走它 | 仅当 `SIM_V1_FALLBACK === true && !ready` 时可跑；`ready` 为真时走 `cust2DemandSlice` 驱动的到店分支 |
| R3 | `_custTick` 逐客结账分支（`ready` 为假时）：每人结账即调一次 `_emitPay`（不走切片末汇总） | `sim.js:1789–1797`（`if (ready) {...} else {...}` 的 else） | **退役**。与 R2 是同一回退的结算一半，只许成对出现 | 与 R2 同一守卫；`ready` 为真时只走切片末一次 `_emitPay(store, payN + delivN, ...)` |
| R4 | `settleDay` 公式兜底（`todayArrived == 0` 时用 `expectedTraffic × ¥33` 估算营收） | 已删（`sim.js:1368` 注释「零事件就是零营收——旧版公式兜底支路已删除」） | **已退役，核对即可**。代码组 grep 确认无残留调用 | —（无开关） |
| R5 | `_consumeInventory` 比例扣减（按总订单数 × 负载系数扣库存） | 已换（`sim.js:1022`：`SIM._consumeInventory = SIM._consumeByEvents`，旧名只留别名） | **已退役，核对即可** | —（别名保留，不许再指回比例实现） |
| R6 | `payday` 只播报不扣款（日界排 `payday` 事件只播报「现金充足」） | 已换（`sim.js:1117` 注释「废除 payday 只播报」；扣款走发薪单据，`sim.js:1306` 的 `payday(e)` 只作发薪日标记） | **已退役，核对即可** | — |
| R7 | `SIM.data.addCash` 直写现金（无科目、无业务引用） | 已换（`sim.js:93–101`：`addCash` 保留函数名，内部转 `LEDGER.post`，强制带 `acct/bizRef`） | **已退役，核对即可**。`sim.js:1415–1417` 的 LEDGER 未落地回退支路保留（`LEDGER` 未加载时才走，带科目，不算直写） | — |
| K1 | `SIM._flagshipTick = SIM._custTick`（别名） | `sim.js`（`_custTick` 末尾） | **保留**。同一函数引用，不跑两套；`flagshipId` 只作展示锚点 | — |
| K2 | `_flowStep` 的 CUST2 就绪守卫 | `sim.js:1514` | **保留**。这是互斥守卫本身，不是回退 | 就绪时详细店只跑 `_custTick`，聚合店不走 `_flowStep`（走 `_aggGenDay`） |
| K3 | `expectedTraffic` 公式本身与缓存 | `sim.js:352` | **保留**。它是聚合店结算依据与七系统契约注入口（§2.5），不是「旧规则」；退役的只是拿它当详细店到店来源的用法（R1/R2） | 聚合店批次快照（`sim.js:251`）与回退分支以外，详细店到店不许再读它（grep 自查，§10 坑 ①） |
| K4 | `SIM._flowAll` 的大步长拆片 | `sim.js:1500–1508` | **保留**。大步长拆成 5 分钟切片逐片推进，与 `_advance` 同口径 | 旧的逐店 `flowTick` 路径已删，不许恢复 |

**互斥守卫（硬规则）**：`_flowStep` 与 `_custTick` 的入口各加一次断言——
若 `CUST2_READY` 为真且 `SIM_V1_FALLBACK` 为真，记一次 `SIM._perf.v1FallbackConflict`
（计数器，只计数不抛错、不中断推进），并强制走 V2 路径。两套到店逻辑
在同一局里同时跑是「晨间双算」同款事故（配送集成前科），验收用例 C1 抓它：
就绪世界里 `SIM.today.customers` 的日增量 ≈ `Σ demand.total`，不是两倍
（阶段 2 §10 坑 ③ 的同款自查，本批保留）。

**新开关 `SIM_V1_FALLBACK`**：`sim.js` 顶部 `var SIM_V1_FALLBACK = false;`
（与 `SIM_V1_FALLBACK` 同名的 `var` 声明，不许用 `SIM` 的属性动态挂——
`SIM.reset()` 会清 `SIM` 的运行时字段，开关必须活在模块级、不被 reset 清掉）。
生产构建恒 `false`；只许两处置 `true`：① 测试夹具 `createSim2World`
（无 cust2 的阶段 1 世界，见 §1.2 对 `sim2-shadow.js` 的改动点）；
② 回退流程（§2.3，由主 agent 在回退操作里显式置位并写进回退记录）。
开关的当前值进 `SIM._perf` 不进存档（它是构建 / 流程属性，不是游戏状态）。

### 2.2 影子双跑 7 日对账（A/B 夹具对账，不通过不切）

> 设计稿 §8 阶段 5 原文：「连续 7 个游戏日，V1/V2 日营收与现金差异 <0.5%
> （差异逐项有解释清单）」。按 §0 裁决 1，本批的可执行形态如下
> （V1 生产引擎已不存在，无法在生产里双跑）。

| 项 | 定案值 |
|---|---|
| 对照组 A（基线） | 冻结的 v2.0 构建：`twin-repo` 的 v2.0 提交 `3e6d38e`（线上 md5 `66ca900e6666e059d70b83666ecbb1a1` 的构建来源）。夹具世界构造器与 v2.1 侧**同一份代码**（`sim2-shadow.js` 的 `createEmp3World`，不许两边各写一套世界——世界不同，对账无意义）；若 v2.0 侧缺 `createEmp3World` 之后的夹具改动，以 v2.1 侧的构造器为准、两边共用 |
| 实验组 B（待切） | 当前 `sandbox/` 的 v2.1 构建（含 §4/§5/§6 全部改动，不含回放 UI——回放只读，不影响模拟数，对账不跑它） |
| 种子与操作序列 | 种子 42 / 7 / 123 三组；每组只跑 `SIM.tick(1440)` 逐日推进 7 天（第 214 天起，`tick` 序列完全一致，中间不插玩家操作——玩家操作不可复现，对账先做无操作基线；有操作序列的对账是第二批，不在本批验收里） |
| 对账量（逐日逐项） | 每店每日 `revC`（`lastSettle.perStore`）、全店日营收 `Σ revC`、日终现金（`GAME.state.money.cash`，分）、总账恒等式（`LEDGER.verify().ok`） |
| 通过线 | 任意一日：\|日营收差\| / 当日营收 < 0.5% **且** \|现金差\| / 当日现金 < 0.5%（现金分母取当日现金绝对值；现金为 0 的边界日用绝对差 < ¥100 兜底，不断言比值）。三组种子 × 7 天 = 21 个日对账点，**全部**通过才切；一个点失败即不切 |
| 差异解释清单 | 任何非零差异（即使 <0.5%）必须逐项列出原因，逐项归属到以下四类之一，不许写「随机波动」：① 升级阈值改动（§4）→ 升级时机变 → 区域经理计划时机变 → `health` 变化时点变 → `trafficFactor` 变（预期唯一的有因差异源，量级应 <0.1%）；② `reset` 修复（§5）→ 当日统计保留，不影响营收与现金（预期差异 0，若出现差异即为实现错误）；③ 视察口径（§6）→ 只改显示，不影响营收与现金（预期差异 0）；④ 其余 → 未解释差异，按失败处理。清单写进测试输出（`shadowAB` 返回的 `diffs[]` 每项带 `kind` 与数值），不只打通过 / 失败 |
| 内部一致性（B 组自身） | 每组 7 天内每天跑 `shadowCheckLastSettle`（现有口径，不改）：`Σ store.pay == revC`（逐分）、`journal rev_store.inC == Σ(revC − delivC)`、`LEDGER.verify().ok`、`SIM2.balanceAt(今日) == 现金`。内部对账不过，A/B 对账免谈 |
| 夹具实现 | `sim2-shadow.js` 加 `shadowAB(days, seeds)`：对每组种子，用同一构造器建两个世界（A 侧加载 v2.0 的 `sim.js` / `cust2.js` / `emp3.js` 文本——从 `twin-repo` 的 v2.0 提交取文件内容，不许把 v2.0 代码拷进 `sandbox/`；B 侧加载当前 `sandbox/` 文本），各跑 7 天，逐日取对账量并比较，返回 `{ ok, days: [{seed, day, revA, revB, cashA, cashB, diffs[]}] }`。A 侧文件读取路径由代码组在 `sim2-shadow.js` 顶部写死（`twin-repo` 的 v2.0 提交路径），不许读当前 `sandbox/` 的旧备份充当 A 侧 |

### 2.3 回退开关与回退条件

| 项 | 定案值 |
|---|---|
| 开关 | `SIM_V1_FALLBACK`（§2.1）。整切后生产值 `false`；回退时由主 agent 显式置 `true` |
| 回退条件（任一成立即回退，不许「再观察一天」） | ① 整切后任意一日 `shadowCheckLastSettle` 失败（结算对账不过）；② `LEDGER.verify().ok` 为 `false`；③ `_custTick` / `cust2DemandSlice` / `emp3MgrTick` 抛错导致推进中断（`pageerror` 或 tick 停滞）；④ 快进 1 天耗时连续 3 次 > 150ms（性能预算破，§7 T3） |
| 回退操作（四步，顺序不可换） | ① 停服推进（`SIM.running = false`，不许在坏状态上继续跑）；② 从 `twin_save_v1_bak` 恢复整切前存档（§2.4）；③ 置 `SIM_V1_FALLBACK = true`；④ 重新 `SIM.bind()` 后推进 1 天，跑 `shadowCheckLastSettle` 确认对账恢复，再恢复 `SIM.running`。回退后玩家进度回到整切前存档点（§2.4 已明示此代价），不许用坏状态上的进度「续跑」 |
| 回退后 | 旧档备份键保留（不许回退后立即删 `twin_save_v1_bak`）；问题修复后重新走 §2.2 全套对账，不许跳过失败过的那组种子 |

### 2.4 存档迁移（v2.0 → v2.1）

| 项 | 定案值 |
|---|---|
| 格式 | `TWIN_SAVE_FORMAT` 仍为 1，不改。`GAME.state.sim2` 整体克隆已自动带走 `sim2.cust` / `sim2.emp3`；新字段全部懒种子补齐（下表），不改存档结构 |
| 新字段与补齐点 | `sim2.cutover`：`ledger.js` 的 `sim2Ensure()` 补缺省 `null`；`paidByChannel`：`cust2.js` 的 `_cust2DayStat` 补缺省 `{dine:0, deliv:0, takeaway:0}`（老档条目读到即补）；`EMP3_ESCALATE_U` 是代码常量，不进存档 |
| `cutover` 标记 | 首次 v2.1 启动（`twinSaveBoot` 成功恢复或新开局后）：若 `GAME.state.sim2.cutover` 为空，写 `{ v: '2.1', day: GAME.state.time.day }`。它是「这份档已过整切」的标记，只写一次，不随每次保存改写 |
| 备份键（**新增**，设计稿 §4.3 承诺过、现状无此键） | `twin_save_v1_bak`（localStorage，与主档同源、不同键）。写入时机：v2.1 首次启动检测到待迁移旧档（`cutover` 为空）时，**先**把该档 payload 原文抄进 `twin_save_v1_bak`，**再**写 `cutover` 标记与后续保存。写入失败（配额）时不阻塞启动，但须在启动返回里记 `backup: false`（主 agent 可见），回退流程届时改走「重建新局」分支（§2.3 的步骤 ② 注明）。备份键不进云同步（与 Tier B sidecar 同款：只同步主档） |
| 迁移失败 | 读档失败（`twinSaveRestorePayload` 返回 `!ok`）时走现有 `twinSaveBootFresh`（新开局），不许用半恢复状态续跑；`twin_save_v1_bak` 有内容时，主 agent 可手动用它恢复（恢复路径与主档同一函数，只换键名） |
| 老档推进验证 | v2.0 存档读入后：状态逐项一致（门店 / 员工 / 现金 / 审批 / 七系统域），`sim2.cust.dayStats` / `sim2.emp3.dayStats` 当日统计保留（§5 的回归断言覆盖），推进 1 天后 `cust.daySummary` / `emp.daySummary` 从读入日起积累、不重不漏（`daySummaryDone` 去重不断言重复生成） |

### 2.5 七系统契约回归（整切不得破坏的契约，逐条复跑）

> 契约表全文见阶段 2 §3 与阶段 3 §3（8 条，本批不重抄，只写整切的
> 回归方式与新增注意点）。七系统模块一行不改就能跑在 v2.1 上，
> 契约专项测试为证。

| # | 契约（§5.2 原文口径） | 整切的改动点 | 回归用例 |
|---|---|---|---|
| 1 | 竞争：系数乘入 `expectedTraffic`（下限 0.72）；收入侧 `priceFactor` 消费点；`RIVALS.trafficFactor` 纯函数接口 | 无。R1/R2 退役后详细店到店不再读 `expectedTraffic`，聚合店仍读（K3） | S1/S2/S3 契约用例（复跑）+ C1（就绪世界无双算） |
| 2 | 口碑：`CUST.repFactor(store)`（0.78–1.15）；排队流失信号日界转交 `CUST.addImpulse`（一天一店一次） | 无。`reset` 修复不改交接时序（交接仍在 `_onDayBoundary` 开头、清零之前） | S1/S2/S3 契约用例（复跑）+ §5 的 R2（恢复后次日 `queue` 冲击仍一天一店一次） |
| 3 | 菜品：菜单系数在 `expectedTraffic` 与营销系数并列乘入；`settleDay` 的 `foodC` 并账行；`dishDayTick` 按「刚结束那天」的真实结账数归属 | 无。`dishDayTick` 的结账数输入口径本批不动（§6.4 的跟进另立项，不在本批改） | S1/S2/S3 契约用例（复跑） |
| 4 | 银行：自订 `GAME.on('time')` 日界、逐日补跑、按合同 `lastInterestDay` 计息；与 op385 计息先后（op385 先、银行后）；不读 SIM 内部状态 | 无。本批不新增 `GAME.on('time')` 订阅（回放是玩家点开才跑的只读投影，不订阅时间） | S1 契约用例（复跑，`GAME.on('time')` 四系统日界标记推进） |
| 5 | 信用：日界巡查银行贷款与税务事实；`creditInvoiceCap` 只供读数、一期不回压 `SIM.calcTax` | 无 | S1 契约用例（复跑） |
| 6 | 资本：与 SIM 同级、自订 `time` 日界、共用时间与种子口径；创始人薪酬挂 SIM 发薪链 | 无 | S1 契约用例（复跑） |
| 7 | 估值：日界滞后一日读 `SIM.lastSettle` 采月度快照（`source:'live'`）——`lastSettle` 必须继续产出同形状（`day/rev/profit/perStore`） | 无。`lastSettle` 形状与 `perStore.revC/profitC` 分字段不动；回放不另产 `lastSettle` | S1/S2/S3 契约用例（复跑）+ A3（`Σ cust.pay == Σ store.pay == revC`，整切后仍逐分相等） |
| 8 | 配送契约：`deliveryTick` 挂 tick 推进、`delivSignFromFlow` 单点入现金、`delivTakeFoodCost` 结算并账 | 无。外卖结账仍走 `delivSignFromFlow` 单点入账（§6 的结算真相依赖它） | S1/S2/S3 契约用例（复跑，配送三接点函数存在）+ A4（外卖单 `delivSignFromFlow` 恰一次、堂食单 `_emitPay` 恰一次、无双算） |

---

## 3. 回放 UI（只读模式）

### 3.1 回放能给什么、不能给什么（投影模型，先定边界再写界面）

> 依据：设计稿 §2.4（快照 + 事件重演）与 §4.2（回放窗口）；现状：
> `SIM2.snapshot()` 是轻快照（`ledger.js:126–140`），`maybeSnapshot` 每 7 日
> 自动补一份（环 5 份，`ledger.js:141–149`，经 `GAME.on('time')` 日界订阅触发，
> `ledger.js:295–303`）。本批不扩展快照内容（§0 裁决 2）。

**回放日视图 = 以下四类现成数据的投影，不重建世界**：

| 行 | 内容 | 来源（全部现成，不新算） | 缺了怎么办 |
|---|---|---|---|
| 当日营收（分店 / 合计） | 每店当日 `revC`（分）与单数 | Tier A `store.pay` 事件载荷（`payload: {count, amountC}`，按 `day + storeId` 求和；`_emitPay` 经 `SIM._ev` 进 Tier A，`sim.js:196–206`） | 当日无 `store.pay` 事件 → 该店营收 0（零事件就是零营收，不估算） |
| 当日客流与评价 | 到店 / 结账 / 流失（分原因）/ 平均等候 / 平均评分 | Tier A `cust.daySummary` 载荷（每店每天 1 条，`cust2.js` 的 `cust2DayClose` 生成） | 无该店当日 `daySummary`（如停业店、迁移前旧日）→ 该店客流区写「这家店那天没开门」或「那天的记录里没有这一项」，不拿别处数字冒充 |
| 当日后厨 | 出餐均值 / 慢单数 / 轮休班次 | Tier A `emp.daySummary` 载荷（每店每天 1 条，`emp3.js` 的 `emp3DayClose` 生成） | 同上，无载荷即不展示该行 |
| 日终现金与总账日结 | 日终现金（分）、当日总账分科汇总 | 日终现金：**真实日终现金**，早上 = `endCash(day−1)`、晚上 = `endCash(day)`（定义见本节「日现金口径」；主取 `SIM.cashHistory` 当日现金，取不到时用 journal 重建）；分科汇总：`money.journalDaily[day+1].byAcct`（落账日在结算日界当天，见 `sim2-shadow.js` 对账口径第 4 条） | `endCash(day)` 取不到（当日记录缺失且 journal 已淘汰）→ 现金行写「这天以前的账已经归档，只剩当天的总数」，不编数 |
| 当日事件流 | 该日全部 Tier A 事件（按 `seq` 排序） | `GAME.state.evlog`（Tier A，30 天滚动，`ledger.js:203`） | 超出 30 天 → 无事件流（窗口外，§3.6） |

**日现金口径（2026-12-11 补裁决，取代本节旧口径）**：

> 判定：**「晚上账上」显示真实日终现金，不许显示结算前现金。** 界面文案是「晚上账上」，玩家理解为那天结束时账上有多少钱，数字必须与此一致。旧口径 `balanceAt(day)` 是结算前现金——`settleDay` 的 `rev_store` / `rent` / `food` 分录由 `LEDGER.post` 按当前日记账，落账日是 `day+1`（`sim.js:1387–1417`，`sim2-shadow.js` 对账口径第 4 条），`balanceAt(D) = openingC + 已淘汰累计 + Σ day≤D 的 journal`（`ledger.js:154`）不含 D 日结算。探针（`createReplayWorld(42)`）：214 日 `balanceAt = ¥270,141`，真实日终现金 `¥653,519`，相差当日结算 `¥383,378`；243 日相差 `¥263,459`。按旧口径，「晚上账上」每天少报当日结算额——数字名不副实，裁决废止。
>
> 最终公式（`endCash(D)`，单位分；`morning(D) = endCash(D−1)`，`evening(D) = endCash(D)`）：
>
> 1. **主取 `SIM.cashHistory`**：取 `cashHistory` 中 `day == D` 的条目，`Math.round(h.cash × 100)`。`cashHistory` 由 `_onDayBoundary(D+1)` 在 `settleDay(D)` 之后一次推入（`sim.js:1175`），此后冻结（只满 120 条时移出最旧一条），已结算日的投影因此不漂移（R7/R7b 仍成立）。注意 `cashHistory.cash` 是整元（`Math.round`，`sim.js:1175`），主取口径为元精度。
> 2. **当日未结算（`D == today`）**：`evening = SIM2.balanceAt(D)`，即当前现金（`LEDGER.verify` 恒等式下 `balanceAt(today) == 当前现金`，S2b 同款）。这天还没过完，「晚上账上」就是此刻账上；当天数字随 live 走是正确的，R7/R7b 的冻结断言只覆盖已结算日（`D < today`）。
> 3. **重建（`cashHistory` 缺失时）**：`evening = balanceAt(D) + settleNet(D)`，其中 `settleNet(D) = journalDaily[D+1].byAcct` 三科净额 `rev_store.inC − rent.outC − food.outC`（与本节分科行同一行、同一三科；缺科按 0；`misc` 不进）。前提是 `balanceAt(D)` 非 `null` 且 `journalDaily[D+1]` 存在，否则为 `null`。`cashHistory` 是运行期数组、不进存档（`sim.js:40`，`save.js` 不存它），读档后、或超出 120 天时主取失效，重建是唯一能还原真实日终现金的口径；`journalDaily` 在 `GAME.state.money` 里，随 `money` 状态整体进出存档（`save.js` ②步整体覆盖），且从不裁剪，故重建在读档后仍可用。
> 4. **`morning(D) = endCash(D−1)`**：早上取同一函数、同一优先级，故 `morning(D) ≡ evening(D−1)` 链式一致；不许早上、晚上各取不同源。
> 5. **取不到 → `null`**：现金行显示「—」，并按本表「缺了怎么办」列写归档句，不编数。
>
> `cashFromHistory` 的新定义：`(D < today) && cashHistory[D] 缺失`（即走了重建或取不到）时为真；`D == today` 时恒为假（当天不是归档）。UI 归档句不变。
>
> 与分科口径的一致性：重建口径下 `evening(D) − balanceAt(D) == 分科净额`（同一行三科），现金口径与分科口径同源；主取口径下两者相差日界动账，见残差说明。分科取法本身不变（仍只取三科，`misc` 不进投影；R7b 的 `+¥261` 漂移仍由该取法排除）。
>
> 残差说明（已知、不阻塞）：`cashHistory[D]` 是在 `_onDayBoundary(D+1)` 里结算、发薪、利息之后推入的；同一调用里发生在推入前的现金动账——发薪日当天的 `disbursePayroll`（`day % 30 == 1` 时）、经营贷按日利息 `accrueOp385Interest`——已含在 `cashHistory[D]` 里，重建口径不含这两项。故在 `D+1` 为发薪日时重建值比 `cashHistory` 值大约一笔当月发薪（另加当日贷款利息），其余日子两者只差当日贷款利息（小额）；另有 `cashHistory` 的整元舍入（≤¥1）。这是游戏既有的 `cashHistory` 口径，不是回放现编；主取口径下玩家看到的数与游戏自己的日终记录一致。`balanceAt` 本身的定义不变（仍是 journal 复算的当前现金；S2/S2b 的总账恒等式断言不受影响）。

**不给的东西（写死，界面组不许现编）**：某店当日健康分、库存水位、
某位厨师 / 服务员当时的状态、某位客人的个体轨迹（Tier B 元组无 `payload`，
见 §3.2）、对手店当日逐店明细（只有商圈合计）、任何「估算」数。
上线前历史（V2 迁移日前）的日子：`finreport` 按拍板题 3 标注「估算」，
回放里同样只给 `cashHistory` 级总数并标注「估算」，不许把估算包装成
重演结果。

**最近快照的定位**：目标日 `D` 取 `sim2.snapMarks` 里 ≤ `D` 的最大一日
（每 7 日一份，环 5 份）；快照本身只提供锚点（该日日终现金、贷款、
`journalSeq`、`evlogSeq`、`seqNext）与「重演起点」——重演不是从快照
恢复业务状态，而是以快照日为下界、按 `seq` 顺序取 `D` 日的 Tier A 事件
与日汇总拼投影。快照缺失（如新局未满 7 天）时下界取存档起始日，
不许因此拒绝回放（新局 7 天内每天都有 Tier A 事件与日汇总在）。

### 3.2 入口位置与两种浏览方式

| 项 | 定案值 |
|---|---|
| 主入口 | 财务中心「现金与日结」页：日汇总表**每行即入口**（行 = 一天，点行进该日回放）；表头另放一个「翻看前几天」按钮（打开近 30 天日期列表）。若实现时财务页尚无按日行表（以集成组核对为准），退化为单个入口按钮 + 日期列表，不许因此阻塞回放开发——日期列表本身就是入口 |
| 次入口（深链） | 门店详情页「今天店里的客人」卡（`cust2StoreFlowHTML`）底部一行小字链接「看看这家店前几天」，点开即回放该店、默认最近 7 天（有 Tier B 时逐事件，否则按日）。深链只是预筛参数（`storeId`），不另起一套回放 |
| 呈现容器 | 复用现有弹层（从右侧滑出，与门店详情弹层一致）；不新增面板、不新增页签。打开回放时底层 live 界面保持原样（不遮罩、不冻结时钟——时钟继续走，回放投影是打开那一刻的快照，见 §3.4） |
| 按日浏览（30 天内） | 日期列表（近 30 天，每天一行：日期、当日营收合计、当日到店合计）；点一天进日视图（§3.1 的四行 + 该日 Tier A 事件流，按 `seq` 排序）；日视图内可前后翻天（上一天 / 下一天按钮，翻出窗口时按 §3.6 降级） |
| 按事件浏览（7 天内） | 日视图内「看看那天店里发生的事」切换到事件视图：该日 Tier B 事件（`SIM2.tierB`，按 `seq` 排序）+ 该日 Tier A 事件合并、按 `seq` 交错排序；每行：时间（`min` → HH:MM）、店名、游戏文案（§3.5 映射表）。Tier B 元组无 `payload`（sidecar 只存 7 元组，`save.js:609–638`），事件行只写种与店，不写金额与评分——内存里仍有 `payload` 的当日（未重启）可多写金额 / 星级，有就写、没有就不写，**不许用别处数字补** |
| 店筛 | 事件视图与日视图均可按店筛（下拉或店名行点选）；筛后数字只算该店（营收 / 客流 / 事件流），合计行隐藏，不许把全店合计冒充单店数 |
| 关闭 | 关弹层即回 live 界面（重新读 live 状态重绘，不读回放投影）；关闭不写存档、不清 Tier B、不动总账（§3.4 测试抓） |

### 3.3 关键事件可追溯到 `causeSeq` 链

- 点击事件视图里任意一行（Tier A 或 Tier B），下方展开一条链：
  从该事件的 `causeSeq` 出发，在 `GAME.state.evlog`（Tier A，30 天）与
  `SIM2.tierB`（7 天）里按 `seq` 反查，逐环上溯，最多 8 环。
  每环一行：时间 + 店名 + 游戏文案（§3.5 映射表）。
- 链断在何处就停在何处：上游事件已被滚动清理（超出 30 天 / 7 天）时，
  末尾写一句「更早的记录已经归档」，不许编造上游环节。
- 链的起点锚点：`cust.daySummary` 的 `causeSeq` 为当日首个 `cust.demand`
  的 `seq`（阶段 2 §2.5 已定）；`emp.daySummary` 同款（当日首个相关事件）。
  验收用例 R5 断言午市高峰链（`city.signal → cust.demand → cust.choose →
  cust.queue → cust.order → cust.pay → cust.review`）在事件视图里点得开、
  环环相扣（与阶段 2 A1 同款链，复用）。
- `causeSeq` 为 0 的事件（无上游，如 `city.signal`）不展开链，不写空链。

### 3.4 只读铁律（回放不写存档、不动总账）

1. `replay.js` 的 `REPLAY` 对象只许读以下六样：`GAME.state.evlog`、
   `SIM2.tierB`、`GAME.state.sim2.snapshots/snapMarks`、
   `GAME.state.money.journalDaily`、`SIM2.balanceAt()`、`SIM.cashHistory`
   （第六样，§3.1 日现金口径主取，2026-12-11 补裁决加；只读：只查条目，
   不许 `push` / `shift` / 改写——`cashHistory` 是运行期数组，写一次即污染当日记录）。
   不许引用 `GAME.mut`、`GAME.state.money.cash` 的写路径、`LEDGER.post`、
   `SIM.tick`、`SIM.schedule`、`SIM._ev` / `SIM._evB`。自查：
   `grep -n "GAME.mut\|LEDGER.post\|SIM.tick\|SIM.schedule\|SIM._ev" replay.js`
   应为 0（注释除外）。
2. 投影在打开那一刻一次算好（纯对象，与 live 状态断开引用——
   `JSON.parse(JSON.stringify(...))` 深拷或只取原始值字段，不许留
   `dayStats` 等 live 对象的引用）；打开后 live 时钟继续推进，
   投影内容不许跟着变（测试 R7：打开后 `SIM.tick(60)`，投影深比较相等）。
3. 关闭回放不产生任何写操作：关闭前后 `GAME.state.money.cash`、
   `journal.length`、`evlog.length`、`SIM2.tierB.length` 四个数不变
   （测试 R8）；`GAME._bump` 的版本计数不因回放增加（测试内读
   `GAME.state` 的版本号字段或 `mut` 调用计数桩，二选一，测试内写死一种）。
4. 回放期间玩家在别处的操作（如审批、扩张）照常进行——回放弹层不锁
   底层操作；但回放投影本身不刷新（刷新要关了重开，不许边看边变）。

### 3.5 界面文案（只写游戏世界里的事）

> 禁令（用户 2026-12-02 长期规则 + `game_ui_copy_audit` 技能）：
> 架构术语（三层架构、GOAP、Utility AI、决策引擎、规则引擎、状态机、
> LLM、「由员工属性/部门关系/真实业务共同产生」类解释系统怎么实现的文案）、
> 功能清单式副标题、流程清单式副标题、「模型口径」「内部模型」「指挥中心」、
> 「工作台皮肤」一律不得进游戏界面；副标题 / 面包屑 / 空态文案逐条看，
> 不只 grep 关键词。**回放 UI 另禁**：回放、重演、快照、事件、日志、
> 状态机、序号、Tier、因果链、模拟、系数、模型——这些词只许出现在
> 代码注释与规格里，不许进界面。以下「」内文案为示例口径，界面组照此语气写。

| 位置 | 玩家看到什么（示例文案） | 数据来源 |
|---|---|---|
| 入口按钮 | 「翻看前几天」 | — |
| 日期列表行 | 「12月3日 · 营收 ¥X · 来了 Y 位客人」 | §3.1 日汇总 |
| 日视图标题 | 「12月3日那天」+ 店名（筛店时） | 日期 + 店名 |
| 日视图四行 | 「那天结了 X 单，收了 ¥Y」「来了 Z 位客人，等太久走了 W 位」「客人平均等了 V 分钟，打了 U 分」「后厨平均一道菜做 S 分钟，超过 16 分钟的单有 T 单」「那天结束时账上剩 ¥C」 | §3.1 四行 |
| 事件视图标题 | 「那天店里发生的事」 | — |
| 事件行文案（种 → 文案映射表，`replay-ui.js` 顶部集中写，不许散进函数体） | `cust.pay` →「结了账」；`cust.leave` →「等太久走了」；`cust.queue` →「门口排起了队」；`cust.order` →「点了单」；`cust.review` →「客人打了分」；`emp.escalate` →「店长请区域经理来店里看看」；`emp.plan.completed` →「区域经理的改善方案做完了」；`store.kitchen.slow` →「后厨有一单做得慢了」；`store.pay` →「今天的账结清了」；`cust.daySummary` / `emp.daySummary` →「今天的汇总」；其余种一律写「店里有动静」（不许把种名原文贴上界面） | `kind` 字段 |
| 链展开标题 | 「因为……」+ 每环一行（时间 + 文案） | `causeSeq` 链 |
| 空态 / 降级 | 「这家店那天没开门。」「那天的记录已经归档，只剩当天的总数。」「更早的记录已经归档。」 | §3.1 / §3.6 |

### 3.6 回放窗口（30 天 / 7 天，超出即降级，不编数）

| 窗口 | 可做的事 | 超出后 |
|---|---|---|
| 30 天内 | 按日浏览到日粒度状态（§3.1 四行 + Tier A 事件流） | 只剩 `cashHistory` 日总数（120 天）+「估算」标注（迁移日前），无事件流、无分店拆分 |
| 7 天内 | 逐事件浏览（Tier B + Tier A 合并，按 `seq` 排序）+ `causeSeq` 链展开 | 事件视图按钮置灰，写「那天的逐条记录已经归档，只剩当天的总数」；按日浏览仍可用（在 30 天内时） |
| 云存档 | 只同步主存档（Tier A + 日汇总 + 快照锚点）；Tier B 不上云（`ledger.js` 文件头规格已定，`save.js:606` sidecar 只走本机 `localStorage`） | 跨设备回放只到按日粒度，逐事件浏览是本机能力——界面不许承诺跨设备逐条 |

**窗口的执行口径**：`windows()` 返回 `{ dayUntil: 当前日 − 29, eventUntil: 当前日 − 6 }`；
日期列表只列 30 天内的日子（由 `EVLOG.prune` 的 30 天滚动与 `recordTierB`
的 7 天滚动保证数据侧一致，界面侧不再二次算窗口）。
Tier B 写满（120,000 条）时先淘汰 Tier B（`recordTierB` 已实现），
永不挤占主存档（`ledger.js:38–49` 的 sidecar 规格，本批不动）。

---

## 4. 升级触发线调校（v2.0 已知问题）

### 4.1 现状与根因

- 现行规则（`employee/emp3.js:79` `EMP3_ESCALATE_HOURS = 2`，`:828–832`）：
  同一目标效用连续 2 小时 ≥1.0 即升级（`emp.escalate`，Tier A，进
  `sim2.emp3.escalations` 队列）；升级后同一目标 24 小时内不再重复升级
  （`EMP3_ESCALATE_COOLDOWN_MIN = 1440`）。
- 效用公式（阶段 3 §2.4，一字不动）：
  `U(keepCook) = 1.0 × clamp(avgFulfilMin今日 / 16, 0, 1.5)`；
  `U(cutLost) = 1.2 × clamp(lostRate今日 / 0.12, 0, 1.5)`；
  `U(clearBacklog) = 0.8 × clamp(toCook / capCook, 0, 2)`。
  其中 `avgFulfilMin` 为当日 `fulfilMin` 均值（`emp3.js:682` `_emp3AvgFulfilToday`、
  `:737` `emp3GoalUtilities`），`lostRate` 读顾客日统计
  （`emp3.js:688–701` `_emp3LostRateToday`，优先 `sim2.cust.dayStats`，
  回退 `flowState.lost / todayArrived`）。
- 任务书口径「实测自然经营最高效用 keepCook 仅 0.65，几乎够不着」——
  本批用真实对局多日数据重测，复现并定量了它（§4.2）。

### 4.2 探测数据（`tests/unit/esc-probe.mjs`，种子 42/7/123 × 14 天，逐小时采样）

> 探测方法：`createEmp3World(seed)` 建世界，逐小时 `SIM.tick(60)` 后
> 对三店调 `emp3GoalUtilities`，共 3,024 个店·小时样本；
> 模拟升级次数按现行规则算（连续 2 小时 ≥T，24 小时冷却）。
> 两档世界对照：**40 档**（三店 seats 全 40，真实店量级，主依据）与
> **donor 档**（夹具原样，三店 seats 40/250/250，250 座店为测试捐赠者，
> 作高负荷上限）。

**表 1——40 档（主依据）：效用分布**

| 目标 | max | p99 | p95 | p90 | p50 | 均值 | 小时数 ≥1.0 / ≥0.8 / ≥0.6 / ≥0.5 |
|---|---|---|---|---|---|---|---|
| `keepCook` | **0.624** | 0.555 | 0.527 | 0.500 | 0.427 | 0.373 | 0 / 0 / 11 / 306（共 3,024 样本） |
| `cutLost` | 0.000 | 0 | 0 | 0 | 0 | 0.000 | 全 0 |
| `clearBacklog` | 0.000 | 0 | 0 | 0 | 0 | 0.000 | 全 0 |

| 目标 | 日 max（42 个店·日）max / p50 / p90 | 日数 ≥1.0 / ≥0.8 / ≥0.6 / ≥0.5 |
|---|---|---|
| `keepCook` | 0.624 / 0.517 / 0.557 | 0 / 0 / 1 / 29 |
| `cutLost` | 0.000 / 0 / 0 | 全 0 |
| `clearBacklog` | 0.000 / 0 / 0 | 全 0 |

**表 2——40 档：候选阈值下的模拟升级次数（9 个店·种子 × 14 天）**

| 候选阈值（三分目标同值） | 总次数 | 均次 / 店 / 7 天 |
|---|---|---|
| 1.00（现行） | 0 | 0.00 |
| 0.60 | 1 | 0.06 |
| 0.55 / 0.50 / 0.50（分目标，见 §4.3） | 7 | 0.39 |
| **0.50 / 0.50 / 0.50（定案）** | **30** | **1.67** |

**表 3——donor 档（高负荷上限，供参考）：**

| 项 | 数值 |
|---|---|
| `keepCook` max / p95 / p50 | 1.449 / 0.743 / 0.491；小时数 ≥1.0：36 |
| `cutLost` / `clearBacklog` | `cutLost` 全 0；`clearBacklog` max 1.600（午市尖峰 `toCook/capCook` 最高 3.0，效用钳 2.0 × 0.8），小时数 ≥1.0：18 |
| 阈值 1.00 的模拟升级 | 9 次 / 9 店 / 14 天 = 0.50 / 店 / 7 天，且**全部落在 40 座的锚点店**，两家 250 座捐赠店为 0 |
| 阈值 0.50 的模拟升级 | 96 次 / 9 店 / 14 天 = 5.33 / 店 / 7 天（高负荷上限，仍受 24 小时冷却封顶：每目标每周最多 7 次） |

**对任务书「最高 0.65」的核对**：40 档 42 个店·日里 `keepCook` 日 max
最高 0.624、p90 0.557——与「最高仅 0.65」同一量级（差值来自种子与世界
构成），复现成立。donor 档的 1.449 是夹具 artifact（250 座捐赠店把商圈
需求总量抬高，锚点店被连带压满），不是真实游戏的经营强度，**不作**
阈值依据，只作上限参考。

**`cutLost` 与 `clearBacklog` 输入恒为 0 的根因（探测的第二发现）**：
40 档 42 天里到店 4,802 人次、**流失 0 人**（`lostRate` 全程 0.0000），
对手承接每天 261–505 人次、到店每天仅 71–145 人次（3 店合计）——
商圈需求的约八成被对手店分走，到店量远低于服务能力，排队从不积压，
`toCook` 在全部 3,024 个小时采样点均为 0。因此这两个目标的效用
**不是阈值太高，而是输入本身在自然经营里取不到非零值**。降阈值
救不了它们（任何 ≥0.1 的阈值在输入恒 0 时都一样不触发）；它们是
**真实拥堵时的报警器**，不是日常线（§4.3 末段写死此口径）。

### 4.3 定案值：分目标设阈值

| 目标 | 新阈值 | 语义锚点（阈值 = 什么经营状态） | 定案依据 |
|---|---|---|---|
| `keepCook` | **0.50** | `avgFulfilMin` = 8.0 分钟（= 基础制作时长；出餐均值达到「做一道菜本身要多久」） | 分布校准：日 max p50 0.517、29/42 天 ≥0.5；模拟升级 1.67 次 / 店 / 7 天（表 2） |
| `cutLost` | **0.50** | `lostRate` = 5%（每 20 位客人走 1 位） | 语义锚点：低于口碑流失扣分线 12%（`U = 1.2`），高于 0；自然经营输入恒 0，不触发是正确的（§4.2 末段） |
| `clearBacklog` | **0.50** | `toCook / capCook` = 0.625（等着下锅的单超过厨师并行数的六成） | 语义锚点：低于阶段 3 P3 用例的建计划线 1.5（那是「建计划」，这是「求助」）；自然经营输入恒 0，不触发是正确的 |

- 形式：顶部新常量 `EMP3_ESCALATE_U = { keepCook: 0.50, cutLost: 0.50, clearBacklog: 0.50 }`
  （`employee/emp3.js` 顶部参数表，`EMP3_ESCALATE_HOURS` 旁）；升级检查
  `calc.utilities[gk] >= 1.0` 改为 `>= EMP3_ESCALATE_U[gk]`。
  **分目标写、不许写成一个共用常数**：三个数今天碰巧相等，但锚点与量纲
  各不相同，以后调其中一个不许牵连另外两个（§0 裁决 3）。
- 不变：连续 2 小时（`EMP3_ESCALATE_HOURS = 2`）、24 小时冷却
  （`EMP3_ESCALATE_COOLDOWN_MIN = 1440`）、升级事件种 `emp.escalate`
  （Tier A）与队列 `sim2.emp3.escalations`、区域经理优先消费升级的逻辑
  （`life.js`，阶段 3 §2.4）。
- 验收带（写进测试断言，不许只凭感觉）：自然经营（40 档世界，种子 42/7/123 ×
  14 天）模拟升级次数落在 **20–45 次 / 9 店 / 14 天**（定案值实测 30 次，
  带宽 ±50% 容统计波动）；现行阈值 1.00 在同一世界为 0 次（回归对照）。
  上线后若真实对局里升级率持续 > 3 次 / 店 / 7 天（高于定案带上限），
  另立项复核（先查是不是促销 / 节假日 / 健康下滑的真实拥堵），
  **不许静默调回阈值**。
- `keepCook` 0.50 的含义再强调一次：它是「出餐均值达到基础制作时长」，
  不是「出餐慢」——口碑慢线仍是 16 分钟（`U = 1.0`）。升级比口碑扣分
  早半拍发出求助，是设计意图（店长在问题变差评之前请区域经理来看看），
  不是阈值定错了。

### 4.4 测试与文档要求

- `sim2-stage3.test.js` 的 P4 用例：`cutLost` 连续 2 小时 `≥1.0` 改为
  `≥0.50`，注入的 `lostRate` 相应改为 5%（`U = 1.2 × 0.05/0.12 = 0.50`，
  恰在阈值上，另加 6% 的过线组断言升级触发、4% 的线下组断言不触发，
  边界两侧都要有）；其余用例不动；P4 以外的阈值字面不得出现 `1.0`
 （grep 自查：`grep -n ">= 1.0" employee/emp3.js tests/unit/sim2-stage3.test.js`
  应为 0）。
- `sim2-stage5.test.js` 新增 T 组（§7）：分布回归用例直接调
  `esc-probe.mjs` 的同一采样逻辑（种子 42/7/123 × 14 天，40 档），
  断言 §4.3 的验收带；测试文件头注释与 CHANGELOG 的 v2.1 条目必须照录
  表 1–表 2 的关键数字（`keepCook` 日 max p50 0.517、max 0.624；
  阈值 1.00 时 0 次、0.50 时 30 次 / 9 店 / 14 天；`cutLost` /
  `clearBacklog` 自然经营输入恒 0），不许只写「阈值下调」四个字。
- `EMP3UI_TIRED_FATIGUE = 70`（`emp3-ui.js`）不受影响（轮休阈值未动）。

---

## 5. `SIM.reset()` 洗统计修复（v2.0 已知问题，顾客侧）

### 5.1 根因（勘察实证）

- **洗了什么**：`customer/cust2.js:281–295` 的 `cust2ResetRuntime()` 无条件清掉
  `c2.dayStats = {}`（当日分层到店 / 结账 / 流失 / 评价 / 营收累计）、
  `c2.rivalCaptured = {}`、`c2.daySummaryDone = -1`、`c2._day = -1`，
  外加可重建的 `zones` / `demandAcc` / `seeded = false` / `rngState = 0`
  与运行时缓冲 `_cust2Rt.pend/zoneSig/stateObj`。其中 `dayStats` 与
  `rivalCaptured` 是**当日已发生的历史**，清掉即无法重建（需求事件已推进过，
  重算不会得到同一组数）；`zones` / `demandAcc` 可由门店表重建，清掉无妨。
- **为什么读档后恢复的当日统计会被洗掉**：恢复顺序是「先恢复、后 reset」。
  `save.js:491–492`（恢复段 ②j）先把存档的 `g.sim2` 整体克隆进
  `GAME.state.sim2`（含当日 `dayStats`）；随后 `save.js:168` 的
  `_saveRestoreSim` 调 `SIM.reset({ keepEmp3DayStats: true })`；
  `sim.js:1461–1463` 的 `SIM.reset` 无条件调 `cust2ResetRuntime()`（无
  `opts` 透传），把刚恢复的 `dayStats` 清空。读档当天下午的门店详情卡
  与口碑页签因此从零重算（到店 / 结账 / 评价全丢），而总账与 `lastSettle`
  不受影响（它们不在 `cust2ResetRuntime` 的清理范围内）——这正是
  「读档后恢复的当日统计被洗掉」的全部机制。
- **员工侧 v2.0 已修好，是同一 bug 的另一半**：`employee/emp3.js:201–223`
  的 `emp3ResetRuntime(opts)` 遇 `opts.keepDayStats` 即保留 `dayStats` /
  `revHist`（注释写明「v2.0 问题 ①：旧实现 reset → emp3ResetRuntime 全清
  dayStats/revHist，读档后即刻 cookN=0」）；`sim.js:1465–1468` 透传
  `opts.keepEmp3DayStats`；`save.js:161` 与 `:168` 两处调用都带该参数。
  顾客侧漏了同样的透传——不是新 bug，是 v2.0 修复的覆盖遗漏。

### 5.2 修复方案（照抄员工侧模式，不另发明）

| # | 改动点 | 定案 |
|---|---|---|
| 1 | `customer/cust2.js`：`cust2ResetRuntime(opts)` | `opts && opts.keepDayStats` 为真时：**不洗** `dayStats`、`rivalCaptured`、`daySummaryDone`、`firstDemandSeq`（当日历史四件套）；仍清运行时缓冲（`cust2ResetRng()` 的切片缓存、`_cust2Rt.pend/zoneSig/stateObj`）；`zones` / `demandAcc` / `seeded` / `rngState` 在 keep 路径下**保留原值不重建**（它们刚从存档恢复，重建一次是浪费且可能与当日已推进的切片状态错位）。无 `opts` 时行为与现行一字不改（全清） |
| 2 | `sim.js`：`SIM.reset(opts)` 的 `:1461–1463` 行 | 改为与 emp3 行同形：`cust2ResetRuntime(opts && opts.keepCust2DayStats ? { keepDayStats: true } : undefined)`；块注释同步改写（现行注释「顾客运行时缓冲一并清」改为分两路写清：读档路径保留当日统计、新开局 / 种子重建全清） |
| 3 | `save.js`：`_saveRestoreSim` 两处调用 | `:161`（无 sim 快照的旧档路径）与 `:168`（有快照路径）均补 `keepCust2DayStats: true`，与已有的 `keepEmp3DayStats: true` 并列。`:685` 新开局的 `SIM.reset()` 不带参数（新局全清是对的） |
| 4 | 不动 | `SIM.reset()` 对 `SIM.today` / `lastSettle` / `flows` / `queue` / `_payAgg` 的清零（运行时状态，清零是对的）；`SIM.bind()` 的调用点；`emp3ResetRuntime` 与 `keepEmp3DayStats`（已修好的不许动） |

### 5.3 回归断言（`sim2-stage5.test.js` 的 R 组）

| 用例 | 断言 |
|---|---|
| R1 `reset` 读档路径保留当日统计 | `createEmp3World(42)` 跑 1 天（`tick(1440)`），记当日 `dayStats[D].paid` 之和与 `rivalCaptured`；调 `SIM.reset({ keepCust2DayStats: true, keepEmp3DayStats: true })` 后，两者逐值不变；`daySummaryDone` 不变；`zones` 非空（不重建） |
| R2 `reset` 新局路径仍全清 | 同一世界，调 `SIM.reset()`（无参数）后 `dayStats` 为空对象、`rivalCaptured` 为空、`daySummaryDone === -1`、`seeded === false` |
| R3 存档往返保留当日统计 | 同一世界跑 1 天后走 `twinSaveBuildPayload` → `twinSaveRestorePayload` 往返（`save.test.js` 同款往返写法），恢复后当日 `dayStats[D].paid` 之和与往返前逐值相等；再推进到次日日界，`cust.daySummary` 对恢复日恰生成 1 条（`daySummaryDone` 去重，不重复生成）、次日从恢复值续算（`paid` 不归零重算） |
| R4 恢复后口碑冲击不双记 | R3 的世界恢复后次日：流失率 >12% 的店，`queue` 冲击仍一天一店一次（查 `custState().pending` 去重，阶段 2 §3.4 的去重铁律，恢复后首日不因 `dayStats` 保留而多记一次） |

---

## 6. 进店视察显示值口径差（v2.0 已知问题）

### 6.1 根因（勘察实证，逐行对过）

**两处显示读了两个不同的计数器**：

| 显示位置 | 读数 | 代码位置 |
|---|---|---|
| 进店视察轻版 / 重版（「今日客流 X 单」「今日营收 ¥Y」） | `flow.todayPaid` / `flow.todayRev` / `flow.todayArrived`（`SIM.flowState`） | `immersion.js:891–899`（`immStoreVisit`，注释「今日客流按店拆分读 SIM.flowState」）；`twin.html:4655–4663` 为同一函数的拼版产物 |
| 门店详情「今天店里的客人」卡（「今日到店」「今日结账」） | `Σ ds.paidBySeg`（有日统计时），无日统计时回退 `f.todayPaid` | `customer/cust2-ui.js:134–170`（`cust2StoreToday`，`:144–146` 付费分支） |

**两个计数器差的正好是当日外卖单数**。`sim.js` 的 `_custTick`
「结账」分支（CUST2 就绪路径，`sim.js:1762–1796`）：

- 外卖顾客：走 `delivSignFromFlow(store, c.ticket)` 单点入现金
  （`sim.js:1770–1775` 注释：2026-12-10 口径裁决，现金只走签收那一笔），
  计 `delivN++` / `delivC += ticketC`，切片末一次汇总
  `SIM._emitPay(store, payN + delivN, payC + delivC)`（`sim.js:1804–1808`）；
  **不碰 `f.todayPaid`，不碰 `f.todayRev`**。
- 堂食 / 自提顾客：`f.todayPaid++`、`f.todayRev += c.ticket`
  （`sim.js:1777`）。
- 但 `_cust2NotePaid(day, storeId, seg, amountC)`（`sim.js:1788`，
  在堂食 / 外卖分支之外、两者共用）对**两种顾客都记**
  `ds.paidBySeg[seg]++` / `ds.paid++` / `ds.revC += amountC`
  （`customer/cust2.js:782–788`）。

所以：`Σ paidBySeg` = 堂食 + 自提 + 外卖；`f.todayPaid` = 堂食 + 自提；
差值 = 当日外卖结账单数。同理 `f.todayRev` 也少记外卖菜品金额，
而 `immStoreScene` 的 `todayDeliv`（`f.todayDeliv || 0`）在就绪路径下
恒为 0——`f.todayDeliv` 只在旧聚合分支（`sim.js:1566`）与
`_custTick` 的堂食分支里那行事实上不可达的 `if (c.delivery)` 里才累加，
就绪路径的外卖分支根本没写它。

**结算本身是对的**：`_payAgg`（切片末 `_emitPay`，含外卖）与
`Σ cust.pay` 明细（Tier B，含外卖）与 `perStore.revC` 三方逐分相等
（影子对账 A3，`sim2-shadow.js` 的 `shadowCheckLastSettle` 天天在断言），
`settleDay` 发 `rev_store` 时扣减已签收外卖菜品部分（`_delivSettledC`，
A3/A4 裁决），总账恒等式成立。错的只是两处显示各读了一个口径，
玩家在同一家店看到两个「今日 X 单」。

**未就绪路径无此差**：`_flowStep` 聚合分支（`sim.js:1566`）里外卖
与堂食同进 `paidStep`，`f.todayPaid` 本来就是全渠道；
`_custTick` 的 `ready` 为假分支（`sim.js:1789–1797`）同样同进。
差只存在于 CUST2 就绪路径——即玩家实际在玩的路径。

### 6.2 判定：哪边是结算真相

**顾客日统计（`sim2.cust.dayStats` 的 `paid` / `paidBySeg` / `revC`）是结算真相**。
理由三条：① 它与结算事件同源（每位结账顾客恰记一次，与 `cust.pay`
事件一一对应）；② 它与 `_payAgg` / `perStore.revC` 逐分对得上
（`ds.revC == SIM.paySumC(day, storeId)`，见 §6.5 核对方法）；
③ `f.todayPaid` 是 `flowState` 的过程计数器，设计上就不含外卖
（外卖现金走配送签收单点入账，见 `sim.js:1770` 注释），拿它当
「今日结账单数」是读错了口径。

### 6.3 改动点（只统一显示口径，不动模拟计数）

| # | 改动点 | 定案 |
|---|---|---|
| 1 | `customer/cust2.js`：`_cust2DayStat` 补 `paidByChannel` | 新字段 `paidByChannel: { dine: 0, deliv: 0, takeaway: 0 }`，老档条目读到即补齐（与 `_cust2DayStat` 现有的 `lunch/dinner/arrived/paid/lost/revC` 补齐同款写法）。`_cust2NotePaid` 签名加第 5 参 `channel`，`paidByChannel[channel]++`（`channel` 非法值时记 `dine`，不抛错） |
| 2 | `sim.js`：`_custTick` 的 `_cust2NotePaid` 调用点 | 唯一一处（`sim.js:1788`）传 `c.channel`。不改分支结构、不改 `_emitPay` / `delivSignFromFlow` 的调用 |
| 3 | `customer/cust2-ui.js`：`cust2StoreToday` 输出 | 多带 `rev`（有日统计时 `ds.revC`，无时回退 `f.todayRev`）与 `byChannel`（有日统计且任一渠道 > 0 时为 `paidByChannel` 副本，否则 `null`——老档条目全 0 时渠道拆分未知，界面不展示拆分行，不许写「外卖 0 单」冒充）；`paid` 口径不变（已有日统计时 `Σ paidBySeg`，无时回退 `f.todayPaid` 并在注释里写清回退口径是堂食 + 自提） |
| 4 | `customer/cust2-ui.js`：`cust2StoreFlowHTML` 结账行 | 在结账行下多一行渠道拆分（只有 `byChannel` 非空时）：「堂食 A 单 · 外卖 B 单 · 自提 C 单」（A+B+C 恒等于结账总数，测试抓）；其余行不动 |
| 5 | `sandbox/immersion.js`：`immStoreVisit`（`:891–899`） | CUST2 就绪（`typeof CUST2UI !== 'undefined' && CUST2UI.storeToday`）时：`todayOrders = t.paid`、`todayRev = t.rev`、`todayArrived = t.arrived`（`t = CUST2UI.storeToday(s)`）；无日统计 / CUST2 未就绪时回退现行 `flowState` 读数（回退口径写进注释：堂食 + 自提，不含外卖）。旧注释「今日客流按店拆分读 SIM.flowState」同步改写 |
| 6 | `sandbox/immersion.js`：`immStoreScene` 的 `todayDeliv` | 改读 `byChannel.deliv`（`CUST2UI.storeToday(s).byChannel` 非空时取 `.deliv`，否则 `null`，界面写「—」不编数）；`hall` / `kitchen` 的实时读数（`queue/seated/toCook/cooking/ready`）仍读 `flowState`（那是实时状态，不是结算数） |

### 6.4 不动的口径与跟进（写死，防顺手扩大）

- **`f.todayPaid` / `f.todayRev` / `f.todayDeliv` 的累加语义本批不动**。
  除视察与详情卡外，还有两处读者依赖现行语义：`dish/dishes.js:725–730`
  的菜品归属（「某店某日的真实结账数：优先 SIM 逐客 todayPaid」）与
  `citystats.js:166` 的城市展示。改累加语义会连带改菜品归属数，
  那是另一个口径决策，**另立项核对，不在本批改**——本批只统一
  「进店视察场景」的显示口径（任务书原话），实现方式是显示层改读
  同一个适配层，不是改模拟层。
- `SIM.today.orders` / `SIM.today.rev`（顶栏 / 日汇总读数）本批不动：
  它们在堂食分支累加（`sim.js:1779`），外卖部分经 `delivSignFromFlow`
  内的现金路径另计——顶栏口径另有对账（`shadowCheckLastSettle` 的
  `cashHistory` 项），不在本批核对范围内。

### 6.5 核对方法（代码组执行，测试 R 组覆盖）

1. 探测（复现差值）：`createEmp3World(42)` 跑 1 天（配送在场），逐店取
   `Σ paidBySeg`、`f.todayPaid`、`paidByChannel.deliv`，断言
   `Σ paidBySeg − f.todayPaid == paidByChannel.deliv` 且 `> 0`
   （外卖占比约 25%–35%，差值必为正；若差值为 0，先查配送是否加载，
   不许把「无外卖的世界」当成通过）。
2. 结算真相核对：同世界同日，断言 `ds.revC == SIM.paySumC(day, storeId)`
   （逐分）且 `Σ cust.pay 明细（Tier B 汇总）== Σ store.pay`（影子 A3 口径复用）。
3. 显示一致核对：同世界同日，断言 `CUST2UI.storeToday(s).paid == immStoreVisit(s.id).todayOrders`
   且 `CUST2UI.storeToday(s).rev == immStoreVisit(s.id).todayRev`
   （`immersion.js` 须加载进夹具世界——`createReplayWorld` 复用同一加载表，
   见 §1.2；`immersion.js` 未加载时该断言跳过，不算失败）。
4. 渠道拆分恒等：`byChannel.dine + byChannel.deliv + byChannel.takeaway == ds.paid`
   （逐店逐日）；老档条目（`paidByChannel` 全 0 但 `paid > 0`）断言
   `byChannel === null`（不展示拆分）。

---

## 7. 验收映射（按 SIMV2-DESIGN.md §8 阶段 5，逐条对应测试用例）

> 测试文件：`sandbox/tests/unit/sim2-stage5.test.js`（新）。
> 夹具：`createEmp3World(seed)`（阶段 3）+ `createReplayWorld(seed)`（§1.2，
> 含 replay 与 immersion）。午市高峰剧本统一用工作日 11:00–13:00、
> 天河商圈（种子 42，`SIM.tick` 推进，与阶段 2/3 §6 同款注入方式）。
> 统计断言的显著性口径与阶段 2 §6 同款：分布偏移用「两组各跑 5 个种子，
> 偏移方向 5/5 一致且均值差 > 2 倍标准误」判定，不用单一种子的单次差值下结论。

### 7.1 §8 阶段 5 第 1 条：影子双跑 7 日对账

| 用例 | 断言 |
|---|---|
| S1 A/B 对账 7 日（§2.2） | `shadowAB(7, [42, 7, 123])`：21 个日对账点全部通过（日营收差与现金差均 <0.5%，现金为 0 的边界日用绝对差 < ¥100）；`diffs[]` 每项带 `kind`（①–④）与数值，无「随机波动」类解释；A/B 任一组内部 `shadowCheckLastSettle` 全过 |
| S2 内部一致性（B 组自身 7 天） | `createEmp3World(42)` 跑 7 天，每天 `shadowCheckLastSettle` 全过（`Σ store.pay == revC` 逐分、`journal rev_store.inC == Σ(revC − delivC)`、`LEDGER.verify().ok`、`SIM2.balanceAt(今日) == 现金`） |
| S3 互斥守卫（不留两套并行偷跑） | 就绪世界置 `SIM_V1_FALLBACK = true` 后跑 1 天：`SIM.today.customers` 日增量 ≈ `Σ demand.total`（误差 < 2%，不是两倍）；`SIM._perf.v1FallbackConflict` 计数 > 0（守卫触发过）；`_flowStep` 聚合分支的到店计数不增加（`todayArrived` 与 `Σ demand` 对得上） |
| S4 回退开关默认关 | 新建世界（`createEmp3World` / `createSim2World`）断言 `SIM_V1_FALLBACK === false`；`SIM.reset()` 后仍为 `false`（reset 不清开关）；`createSim2World`（无 cust2）建世界后断言开关为 `true`（夹具置位，阶段 1 世界仍跑旧分支） |

### 7.2 §8 阶段 5 第 2 条：存档迁移

| 用例 | 断言 |
|---|---|
| M1 v2.0 老档读入 | v2.0 存档（无 `sim2.cutover`、无 `paidByChannel`）读入：状态逐项一致（门店 / 员工 / 现金 / 审批 / 七系统域），`sim2.cutover` 懒种子补齐（首次启动后写 `{v:'2.1', day}`），`paidByChannel` 读到即补 `{dine:0, deliv:0, takeaway:0}`，`TWIN_SAVE_FORMAT` 仍为 1；推进 1 天后 `cust.daySummary` / `emp.daySummary` 从读入日起积累 |
| M2 备份键写入 | 首次启动待迁移旧档：`twin_save_v1_bak` 被写一份与待迁移档逐字节一致的 payload（测试用内存 storage 桩）；已带 `cutover` 标记的档再次启动不重写备份键 |
| M3 迁移失败可回退 | 构造损坏的主档（`twinSaveRestorePayload` 返回 `!ok`）：启动走新开局，不抛错；随后用 `twin_save_v1_bak` 的 payload 走同一恢复函数成功恢复（状态与备份时一致） |

### 7.3 §8 阶段 5 第 3 条：契约回归 + 性能 + 存档体积

| 用例 | 断言 |
|---|---|
| T1 契约回归 | `sim2-stage1.test.js`、`sim2-stage2.test.js`、`sim2-stage3.test.js` 全过（七系统契约专项原样过）；`customer-invariants`、`competition-invariants`、`dish-invariants`、`sim2-ledger`、`cust2-invariants`、`emp3-invariants` 全过；零 pageerror（冒烟沿用 `test-all.sh`，另跑 `twin-repo/twin.html` 浏览器验证，见 AGENTS.md） |
| T2 确定性 | 同种子（42）两次独立建世界、同样操作（`tick(1440)×3`）：`SIM2.tierB` 的 `cust.*` / `emp.*` 事件序列逐条一致；`dayStats` 逐值一致；现金 / 总账逐分一致（阶段 2/3 D1/T1 口径的合集） |
| T3 性能预算 | 68 店快进 1 天 ≤ 150ms（预热后 3 次中位数，`bench-sim.mjs` 同款世界 + cust2 + emp3 加载；基线：v2.0 实测 137.79ms，留给阶段 5 的余量约 12ms——回放只读不进 tick，整切三处守卫是 O(1) 判断，不得超支）；1× 实时 5 分钟步均值 ≤ 1ms；单日 Tier B 事件 ≤ 15,000 条；主存档一年 ≤ 4MB（回放零新增 Tier A：`cust.daySummary` / `emp.daySummary` 已有，不新增事件种） |
| T4 快进 ≡ 逐日推进 | 同种子：一次 `tick(43200)`（30 天）vs 30 次 `tick(1440)`：现金、累计营收 / 利润、总账（条数 / 淘汰累计 / 金额）、各店累计到店 / 流失 / `cookMin` 均值逐分一致（阶段 1/2/3 确定性用例的口径，扩到回放窗口内的快照 `snapMarks` 一致） |

### 7.4 回放 UI（§3 的验收）

| 用例 | 断言 |
|---|---|
| R5 午市高峰链可追溯 | 注入工作日 11:00–13:00 天河商圈：事件视图里点开任一 `cust.review`，`causeSeq` 链上溯 8 环内回到当日 `city.signal`，每环 `causeSeq` 指向上一环的 `seq`，无断环；`cust.daySummary` 的 `causeSeq` 为当日首个 `cust.demand` 的 seq |
| R6 日视图数字与结算一致 | 任一日：回放日视图的每店营收 == 该店 `Σ store.pay`（Tier A 汇总，逐分）；日终现金 == `endCash(day)`（§3.1 日现金口径：早上 = `endCash(D−1)`、晚上 = `endCash(D)`；主取 `SIM.cashHistory` 当日现金，元精度 `Math.round(h.cash × 100)`）；客流 / 评价 / 后厨三行 == 当日 `cust.daySummary` / `emp.daySummary` 载荷逐值相等；无载荷的店显示空态句，不编数。旧的「`balanceAt` 为 `null` 时退 `cashHistory`」分支删除，改为 §3.1 的三级取数（主取 `cashHistory` → 当日未结算取当前现金 → journal 重建 → `null`）；`cashFromHistory` 按 §3.1 新定义断言（`cashHistory` 在时为 `false`） |
| R6b 近期日日终现金——早上 = `endCash(D−1)`、晚上 = `endCash(D)`（§3.1 日现金口径，取代旧 `balanceAt` 口径） | `createReplayWorld(42)` 跑 30 天（today=244）：D=243 时 `proj.cashEveningC == Math.round(cashHistory[243].cash × 100)`、`proj.cashMorningC == Math.round(cashHistory[242].cash × 100)`；且 `|proj.cashEveningC − SIM2.balanceAt(243) − settleNet(243)| ≤ 100 分`，其中 `settleNet(243)` 取 `journalDaily[244]` 三科净额（`rev_store.inC − rent.outC − food.outC`）——此差即当日结算额（探针 ¥263,459），旧口径把它漏掉了，不断言它为 0 |
| R6c 重建口径与读档后回退 | 同一世界：对已结算日 D，`balanceAt(D) + settleNet(D)`（`settleNet` 取 `journalDaily[D+1]` 三科净额，缺科按 0）与 `cashHistory[D].cash` 按元比对相等（整元舍入，差 ≤¥1；D+1 非发薪日、无经营贷利息的夹具世界里两者分值之差 ≤100 分）；清空 `SIM.cashHistory` 模拟读档后（`cashHistory` 不进存档），重开同日投影：`cashEveningC` 与清空前按元相等（差 ≤¥1），`cashMorningC` 同理，`cashFromHistory == true`；`journal` 已淘汰（`balanceAt` 为 `null`）且 `cashHistory` 缺失的日子，现金为 `null`、显示归档句 |
| R7 只读：投影不随 live 变 | 打开回放取投影对象 `P1`（深拷）；`SIM.tick(60)` 后投影仍深等于 `P1`；`grep` 自查 `replay.js` 无 `GAME.mut` / `LEDGER.post` / `SIM.tick` / `SIM.schedule` / `SIM._ev` 调用（注释除外） |
| R8 只读：关闭不写 | 关闭回放前后 `cash` / `journal.length` / `evlog.length` / `tierB.length` 四个数不变；`GAME` 版本计数不变（测试内写死一种读法） |
| R9 窗口降级 | 第 30 天的日子可按日浏览、事件视图按钮置灰（文案为「那天的逐条记录已经归档，只剩当天的总数」）；第 31 天的日子不在日期列表里；7 天内的日子事件视图可用、行按 `seq` 排序、时间格式为 HH:MM |
| R10 文案禁令 | 回放全部界面字符串 grep：禁词表（§3.5：回放、重演、快照、事件、日志、状态机、序号、Tier、因果链、模拟、系数、模型 + 用户长期禁令词）出现 0 次；副标题 / 面包屑 / 空态逐条人工核对（`game_ui_copy_audit` 技能流程） |
| R11 渠道拆分恒等（§6 的一部分，也可放 §7.6） | 见 §7.6 R11 |

### 7.5 升级触发线（§4 的验收）

| 用例 | 断言 |
|---|---|
| E1 分布回归（40 档） | `esc-probe.mjs` 的同一采样逻辑（种子 42/7/123 × 14 天，40 档）：`keepCook` 日 max p50 落在 [0.45, 0.60]、max 落在 [0.55, 0.75]；`cutLost` / `clearBacklog` 小时样本全 0（输入恒 0 的现状不断言改变）；模拟升级总数（分目标 0.50）落在 [20, 45] / 9 店 / 14 天 |
| E2 现行阈值回归对照 | 同一采样逻辑、阈值 1.00：模拟升级总数为 0（40 档）——证明旧阈值确实够不着，不是探测方法变了 |
| E3 边界两侧 | 注入 `lostRate` 5% 的店：`cutLost` 效用恰 0.50，连续 2 小时后升级触发；注入 4% 的店不触发；注入 `avgFulfilMin` 8.0 分钟的店：`keepCook` 效用恰 0.50，连续 2 小时后升级触发；7.9 分钟不触发（边界用例，浮点容差 ±0.01） |
| E4 不刷屏（冷却仍在） | 同一目标效用连续 6 小时 ≥0.50：24 小时内只升级 1 次（冷却 `EMP3_ESCALATE_COOLDOWN_MIN = 1440` 不变）；三目标同时达线时同小时最多 3 次升级（分目标队列，不互相压） |

### 7.6 reset 与视察口径（§5、§6 的验收）

| 用例 | 断言 |
|---|---|
| R1–R4 | 见 §5.3（reset 回归四条） |
| R11 视察口径统一 | `createEmp3World(42)` 跑 1 天（配送在场）：逐店 `Σ paidBySeg − f.todayPaid == paidByChannel.deliv > 0`；`ds.revC == SIM.paySumC(day, storeId)`（逐分）；`CUST2UI.storeToday(s).paid == immStoreVisit(s.id).todayOrders` 且 `rev` 相等（`immersion.js` 加载时；未加载跳过）；`byChannel` 三项和 == `ds.paid`；老档条目（`paidByChannel` 全 0 但 `paid > 0`）时 `byChannel === null` |
| R12 回退路径无此差 | `createSim2World(42)`（无 cust2，`SIM_V1_FALLBACK = true`）跑 1 天：`f.todayPaid` 与 `Σ store.pay` 的单数一致（聚合分支本来就是全渠道，无差可修，不断言 `paidByChannel`） |

---

## 8. 明确不在范围

| 不做 | 理由 / 替代 |
|---|---|
| 城市总览 / 区县条切城后仍广州专属 | v2.0 已知问题，本批不动；不要写进实现（任务书明令） |
| 成都公交覆盖薄 | v2.0 已知问题，本批不动；不要写进实现（任务书明令） |
| 城市信号两套天气 RNG 统一（`SIM.weatherFactor` vs `cityWeather`） | 阶段 2 §7-⑤ 的遗留，本批只认 `SIM` 那套；统一是城市模拟的事 |
| 顾客个体长期记忆、全城逐客 | 阶段 2 §8 已定不做；复购仍靠口碑矩阵 |
| 聚合店建岗位个体 / 逐客 | 阶段 3 §8 已定不做；聚合店只记班次汇总与每小时 1 批事件 |
| 关键人物 AI（真实大模型调用） | 拍板题 6：一期只留接口，`llmNarrate` 模板钩子不变 |
| 扩展轻快照内容（往 `SIM2.snapshot()` 里加业务明细） | 体积预算不变；回放缺的项不展示、不编数（§3.1） |
| Tier B 上云、存档格式升级 | `format` 仍为 1；Tier B 只走本机 sidecar |
| 改 `f.todayPaid` / `f.todayRev` 的累加语义 | 显示层统一已够用；菜品归属口径另立项（§6.4） |
| 生产双引擎（V1 与 V2 同时跑、同时写） | §0 裁决 1：对账只在夹具里 A/B 跑，生产永远只跑一套 |
| 新增面板 / 页签 | 回放只进现有弹层与现有两处入口（§3.2）；不新增任何面板 |
| `expectedTraffic` 公式、缓存键、`settleDay`、`LEDGER` 科目、`SIM` 时钟语义（0/1/2/4 速、5 分钟步进） | 全部冻结，见 §1.2「禁止」列 |

---

## 9. 定案裁决（与设计稿不一致处，以本规格为准）

| # | 设计稿原文 | 本规格裁决 | 理由 |
|---|---|---|---|
| 1 | SIMV2 §4.3 / §8 阶段 5：「影子双跑后整切（开发期 V2 以影子模式与 V1 并行，V2 只算不写）」 | 改为夹具 A/B 对账（§2.2）：冻结 v2.0 构建 vs v2.1 构建，同种子同操作各跑 7 天，逐日对账；生产不建双引擎 | V1 生产主链在 v2.0 前已退役，无可并行的 V1 引擎；生产双跑是「晨间双算」同款事故源 |
| 2 | SIMV2 §2.4：「加载目标日最近快照 → 按 seq 重演 Tier A 事件 → 渲染该日状态」 | 快照只作锚点与下界（§3.1）：日视图是 Tier A 事件 + 日汇总 + `endCash` 的投影，不重建完整世界状态；快照内容不扩展 | `SIM2.snapshot()` 是轻快照（只含 7 个锚点字段），没有业务明细可恢复；扩展快照会破体积预算 |
| 3 | SIMV2 §4.2 / §10 拍板题 2：回放窗口「30 天内可按事件重演到日粒度状态、7 天内可逐事件回放」 | 执行口径收紧为：30 天内按日浏览（日粒度状态），7 天内逐事件浏览；超出窗口降级为 `cashHistory` 总数 +「估算」标注（§3.6） | 「按事件重演到日粒度」在实现上就是日视图的 Tier A 事件流；逐事件只在 Tier B 窗口内 |
| 4 | SIMV2 §4.3：「迁移失败可回退（保留旧档备份键，V1 代码在整切前不删）」 | 备份键 `twin_save_v1_bak` 本批新加（§2.4，现状无此键）；V1 代码保留在 `SIM_V1_FALLBACK` 开关之后（§2.1），不是无条件保留 | 现状勘察：`save.js` 无任何备份键；不写进规格就会漏实现 |
| 5 | SIMV2 §3.3 / 阶段 3 §2.4：店长升级「同一目标连续 2 小时效用仍 ≥1.0」 | 改为分目标阈值 `EMP3_ESCALATE_U = {keepCook: 0.50, cutLost: 0.50, clearBacklog: 0.50}`（§4），2 小时与 24 小时冷却不变 | 探测实证：阈值 1.00 在真实座位世界 42 个店·日里 0 次触发；0.50 时 1.67 次 / 店 / 7 天 |
| 6 | SIMV2 §2.2：「存档格式不变；老存档读入时懒种子补齐」 | 补一条：懒种子补齐须覆盖「当日统计」——`reset` 不得洗已恢复的当日统计（§5）；`sim2.cutover` 与 `paidByChannel` 列入补齐清单（§2.4） | v2.0 员工侧已修、顾客侧漏修；「补齐」不含「恢复后又被洗掉」 |
| 7 | SIMV2 §10 拍板题 1：聚合店每小时 1 批事件 | 不变（本批不碰聚合层）；整切验收里聚合店仍按阶段 1 口径对账（每日恰 14 批） | 聚合层与整切无关，冻结 |
| 8 | SIMV2 §10 拍板题 3：上线前历史标注「估算」，不许洗白 | 回放里同样执行：迁移日前的日子只给 `cashHistory` 级总数并标注「估算」（§3.1），不许包装成重演结果 | 拍板题 3 的口径覆盖一切呈现面，包括新增的回放 UI |
| 9 | 本规格 §3.1 / §7.4 R6（2026-12-11 原口径）：回放「晚上账上」= `balanceAt(day)`、「早上账上」= `balanceAt(day−1)` | 改为真实日终现金（§3.1「日现金口径」）：早上 = `endCash(D−1)`、晚上 = `endCash(D)`；主取 `SIM.cashHistory` 当日现金，取不到时用 journal 重建 `balanceAt(D) + settleNet(D)`（`settleNet` 取 `journalDaily[D+1]` 三科净额），当日未结算时晚上取当前现金；`morning(D) ≡ evening(D−1)`；`cashFromHistory` 重定义为 `(D < today) && cashHistory[D]` 缺失。`balanceAt` 定义不变，S2/S2b 总账恒等式断言不受影响；分科仍只取三科，`misc` 不进投影；§3.4.1 只读清单由五样加为六样（加 `SIM.cashHistory`，只读） | 探针实证（`createReplayWorld(42)`）：214 日 `balanceAt = ¥270,141`、真实日终现金 `¥653,519`，相差当日结算 `¥383,378`；243 日相差 `¥263,459`。根因：日结分录记在 `day+1`，`balanceAt(D)` 是结算前现金。界面写「晚上账上」，玩家理解为那天结束时账上有多少钱——旧口径每天少报当日结算额，名不副实。另：`cashHistory` 是运行期数组、不进存档，读档后主取失效，故须有 journal 重建口径兜底；残差（发薪日发薪、经营贷日利息、整元舍入 ≤¥1）见 §3.1 残差说明 |

---

## 10. 代码开发组最容易踩的坑（按危险程度排序）

1. **为对账在生产里建双引擎**。A/B 对账只在 `sim2-shadow.js` 的
   `shadowAB` 里跑两份夹具世界；生产里 `CUST2_READY` 与
   `SIM_V1_FALLBACK` 同时为真时必须走 V2、只计数不双跑（§2.1 互斥守卫）。
   自查用例 S3。
2. **回放里调了写操作**。`replay.js` 一行写操作就是事故（回放本应只读，
   写一次就污染总账与存档）。自查：`grep -n "GAME.mut\|LEDGER.post\|SIM.tick\|SIM.schedule\|SIM._ev" replay.js` 应为 0（注释除外）；测试 R7/R8 抓。
3. **快照里塞业务明细**。`SIM2.snapshot()` 只许有 7 个锚点字段；
   往里加健康 / 库存 / 员工状态会把每 7 日一份的快照撑大、破主存档
   一年 ≤4MB 预算。回放缺的项不展示（§3.1），不许「顺手补全快照」。
4. **Tier B 事件写进主存档**。回放逐事件浏览读 `SIM2.tierB` 与 sidecar，
   不许把 Tier B 塞进 `GAME.state.evlog` 或主存档（30 天 × 1.1 万条/日
   会把主存档撑爆，阶段 2 §10 坑 ① 同款）。自查：`grep -n "SIM._ev(" replay*.js` 应为 0。
5. **`reset` 修一半**。`keepCust2DayStats` 必须在 `save.js` 的**两处**
   `_saveRestoreSim` 调用都补（`:161` 无快照路径最容易漏——旧档无 sim
   快照时 `sim2` 已在上游恢复，同样会被洗）。自查用例 R1/R3 各覆盖一条路径。
6. **阈值写成一个共用常数**。`EMP3_ESCALATE_U` 必须分目标写三个键
   （§4.3）；写成 `EMP3_ESCALATE_U = 0.5` 会让以后调一个目标时牵连
   另外两个，且测试 E3 的边界用例无从下手。
7. **把 `cutLost` / `clearBacklog` 的不触发当 bug 修**。两者自然经营
   输入恒为 0（§4.2），阈值 0.50 下仍不触发是正确的；不许为让它们
   「也触发」而继续下调阈值或改效用公式（那会把报警器改成日常线）。
8. **视察改读时顺手改 `f.todayPaid` 语义**。`dishDayTick` 与 `citystats`
   都在读它（§6.4）；本批只改显示层（`immersion.js` 改读适配层），
   不改模拟层。改了 `sim.js:1777` 的累加就是改菜品归属口径，验收 R12
   与 T1 会抓。
9. **`paidByChannel` 老档全 0 时写「外卖 0 单」**。老档条目没有渠道拆分，
   全 0 的意思是「未知」，不是「外卖 0 单」；`byChannel === null` 时
   不展示拆分行（§6.3-3）。写 0 是现编数。
10. **回放界面出现架构词**。禁词表（§3.5）里「回放 / 重演 / 快照 / 事件 /
    日志 / 状态机 / 序号 / Tier / 因果链 / 模拟 / 系数 / 模型」一个都不许进
    界面，包括按钮、标题、空态、链展开标题。自查用例 R10 + 逐条人工核对
    （只 grep 关键词不够，见 AGENTS.md 2026-12-03 教训）。
11. **拼接漏常量块**。`replay.js` / `replay-ui.js` 顶部常量块（事件种 →
    文案映射表、`EMP3_ESCALATE_U` 同款集中参数）必须随文件一起拼进
    twin.html，只拼函数会在运行时报 `ReferenceError`，而页面其他部分
    仍能加载、错误不易察觉（AGENTS.md 2026-12-02 实测教训）。
12. **回退后删备份键**。`twin_save_v1_bak` 在回退后保留（§2.3）；问题修复
    后重新走 §2.2 全套对账，不许跳过失败过的那组种子。

---

## 附 A：勘察索引（代码组核对用，行号为 2026-12-11 勘察时）

- `sim.js:93–101` `SIM.data.addCash`（已转 `LEDGER.post` 适配，无直写）；
  `sim.js:136–145` `SIM._post`；`sim.js:181–204` `_payAgg` / `_delivSettledC` /
  `_emitPay`（`store.pay` 经 `SIM._ev` 进 Tier A）；`sim.js:251` 聚合批次快照读
  `expectedTraffic`；`sim.js:352` `expectedTraffic`；`sim.js:1022`
  `_consumeInventory = _consumeByEvents`；`sim.js:1117` 废除 payday 只播报；
  `sim.js:1306` `payday(e)`；`sim.js:1368` `settleDay`（零事件零营收，公式兜底已删）；
  `sim.js:1387–1417` `settleDay` 的 `rev_store` 扣减外卖菜品部分；
  `sim.js:1420` 日界清零 `todayArrived/todayPaid/todayRev/todayDeliv`；
  `sim.js:1451–1469` `SIM.reset(opts)`（`:1461–1463` 无条件调 `cust2ResetRuntime()`，
  `:1465–1468` 透传 `keepEmp3DayStats`）；`sim.js:1509–1570` `_flowStep`
  （`:1514` CUST2 守卫，`:1522` 聚合分支）；`sim.js:1566` 聚合分支的
  `todayPaid/todayDeliv` 累加；`sim.js:1582` `_custTick` 的 `ready` 判定；
  `sim.js:1647–1670` 旧旗舰店回退；`sim.js:1762–1796` 结账分支
  （外卖 `delivSignFromFlow` + `delivN/delivC`，堂食 `f.todayPaid++`，
  `:1788` `_cust2NotePaid` 两路共用）；`sim.js:1804–1808` 切片末一次 `_emitPay`。
- `ledger.js:60–101` `sim2Ensure`；`ledger.js:103–170` `SIM2`
  （`nextSeq`、轻快照 `snapshot`、`:141` `maybeSnapshot`、`balanceAt`）；
  `ledger.js:203` `EVLOG.record`（Tier A，30 天）；`ledger.js:220` `recordTierB`
  （Tier B，7 天 / 120,000 条）；`ledger.js:261` `restoreTierB`；
  `ledger.js:295–303` 日界订阅（`EVLOG.prune` + `maybeSnapshot`）。
- `store.js:54` `sim2` 字面量（`seqNext/snapMarks/aggSeeded/snapshots/ledgerSeeded`，
  `cust` / `emp3` 子域由各自 `Ensure()` 懒种子）。
- `save.js:91` `TWIN_SAVE_FORMAT = 1`；`save.js:93` `TWIN_SAVE_KEY = 'twin_save_v1'`；
  `save.js:156–200` `_saveRestoreSim`（`:161` / `:168` 两处 `SIM.reset`，
  `:491–492` 恢复段 ②j 的 `sim2` 整体恢复）；`save.js:606–638` Tier B sidecar
  （键 `twin_evlog_v1`，元组 7 字段，无 `payload`）；`save.js:685` 新开局 `SIM.reset()`。
  **无 `twin_save_v1_bak` 备份键（§2.4 新加）**。
- `customer/cust2.js:281–295` `cust2ResetRuntime()`（无条件全清）；
  `customer/cust2.js:736–760` `_cust2DayStat`（条目形状与缺省补齐）；
  `customer/cust2.js:782–788` `_cust2NotePaid`（`paidBySeg` / `paid` / `revC`）；
  `customer/cust2.js` 的 `cust2DayClose`（`cust.daySummary`，Tier A，每店每天 1 条）。
- `customer/cust2-ui.js:128–185` `cust2StoreToday`（`:144–146` `paid` 分支，
  `:170` 无日统计回退）；`cust2-ui.js:292–320` `cust2StoreFlowHTML`
  （「今天店里的客人」卡）。
- `employee/emp3.js:60–97` 顶部常量（`EMP3_ESCALATE_HOURS = 2` 在 `:79`）；
  `employee/emp3.js:201–223` `emp3ResetRuntime(opts)`（`keepDayStats` 模式已落地）；
  `employee/emp3.js:682–760` 效用计算（`_emp3AvgFulfilToday`、 `_emp3LostRateToday`、
  `emp3GoalUtilities`）；`employee/emp3.js:828–832` 升级检查（`>= 1.0`）。
- `employee/emp3-ui.js:341–354` `EMP3_UI_SPLICE` 注释（BLOCKS 字面条目，见附 B）；
  `employee/emp3-ui.js` 的 `EMP3UI_TIRED_FATIGUE = 70`（与 `EMP3_REST_AT` 同值，未动）。
- `immersion.js:891–899` `immStoreVisit`（`todayOrders/todayRev/todayArrived` 读 `flowState`）；
  `immersion.js` 的 `immStoreScene`（`todayDeliv: f.todayDeliv || 0`）。
  `twin.html:4630–4672` / `:4669–4715` 为同一函数的拼版产物，不改源文件不改它。
- `dish/dishes.js:725–730` 菜品归属读 `f.todayPaid`（「真实结账数」）；`citystats.js:166`
  城市展示读 `f.todayPaid / f.todayRev`。
- `tests/unit/sim2-shadow.js`：`createSim2World`（只加载 `ledger.js + sim.js`）、
  `createCustWorld`（3 店天河，1 号店 40 座、2/3 号店 250 座捐赠者）、
  `createEmp3World`、`shadowCheckLastSettle`（A3/A4 口径）、`shadowRun`；
  `tests/unit/sim2-shadow.test.js`（5 天对账，种子 42/7）；
  `tests/unit/sim2-stage3.test.js` P4（`cutLost` 连续 2 小时 ≥1.0）；
  `bench-sim.mjs`（68 店快进 1 天，v2.0 实测 137.79ms，预算 150ms）。
- `scripts/build-twin.mjs`（twin 仓库内）：`:36–37` 的 `emp3` / `emp3-ui`
  两条 BLOCKS 已正确（`emp3` 的 `end` = `emp3-ui` 的 `start`；
  `emp3-ui` 的 `end` = acquire 的 `start`）——见附 B。

---

## 附 B：`emp3-ui.js` 顶部注释修正说明（只改注释，不动代码）

> 任务书附带项。本节只写修正说明，**不写业务代码**；修正本身由代码组
> 按本节执行（两处注释字面，一字不差地改），`build-twin.mjs` 的 BLOCKS
> 清单改动归集成组（本批不改它）。

**矛盾点**：两处注释里的 BLOCKS 字面条目写错了 `emp3-ui` 区块的 `end`，
与正文「`emp3-ui.js` 紧跟 `emp3.js` 之后」矛盾。BLOCKS 是顺序拼接表，
前一区块的 `end` 标记就是后一区块的 `start` 标记（AGENTS.md 2026-12-10
教训）——`end` 必须指向**下一区块**的 `start`，而不是本区块之前的区块。

| 位置 | 旧字面（错） | 按正文修正后（对） |
|---|---|---|
| `employee/EMP3-UI-SPLICE.md:26` | `end: '/* ================= SIM V2 阶段 3 · 员工 Agent（sandbox/employee/emp3.js 拼入，务必与源文件同步改） ================= */'`（`end = emp3` 的 `start`，即 `emp3-ui` 排在 `emp3` **之前**） | `end: '/* ================= 七系统 · acquire/acquire.js（sandbox/acquire/acquire.js 拼入，务必与源文件同步改） ================= */'`（`end` = 下一区块 acquire 的 `start`，`emp3-ui` 紧跟 `emp3` 之后） |
| `employee/emp3-ui.js:348`（`EMP3_UI_SPLICE` 注释内） | `end: "/* ================= 实时模拟引擎 SIM · 已并入 twin（集成见 SIM-DESIGN.md §8） ================= */"`（陈旧的 SIM 时代标记，早已不是任何区块的边界） | 同上，改为 acquire 的 `start` 标记 |

**核对**：`twin-repo/scripts/build-twin.mjs:36–37` 的实际 BLOCKS 已是
正确的（`emp3` 条目的 `end` = `emp3-ui` 的 `start`；`emp3-ui` 条目的
`end` = acquire 的 `start`）——**`build-twin.mjs` 本批不动**，修正只发生在
上述两处注释字面；若集成组核对发现 `build-twin.mjs` 与此不一致，
以集成组的核对为准、由集成组改（系统组 / 代码组不改它）。
`start` 行两处均正确，不动；`emp3-ui.js` 的代码（`EMP3UI` 对象、
`EMP3_UI_READY`、常量块）一字不动；`twin.html` 不动。
