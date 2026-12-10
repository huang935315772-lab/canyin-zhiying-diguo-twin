# SIM V2 阶段 3 · 员工 Agent 实施规格（twin v2.0）

> 状态：规格稿（2026-12-10，系统组）。只做规格，不写业务代码、不拼版。
> 依据：`SIMV2-DESIGN.md`（§2.1–§2.4、§3.3、§4.1、§5.2、§6、§7、§8、§10 拍板题 5/6）、
> `SIMV2-STAGE2-SPEC.md`（§2 全表、§3 契约表、§6 验收映射）、`CUSTOMER-DESIGN.md`、
> `COMPETITION-DESIGN.md`、`DISH-DESIGN.md`、`KITCHEN-DESIGN.md`、`DELIVERY-DESIGN.md`、
> `DATA-ARCHITECTURE.md`，以及代码现状勘察（`sim.js` 1,888 行、`ledger.js`、`store.js`、
> `save.js`、`life.js` 440 行、`talent.js`、`customer/cust2.js` 889 行、
> `customer/customers.js` 739 行、`delivery.js`、`kitchen/kitchen.js`、
> `tests/unit/sim2-stage2.test.js`）。
> 线上基线：v1.9（SIM V2 阶段 2 顾客 Agent 已落地）。阶段 0+1+4 已在 v1.4 落地。
> 存档 `TWIN_SAVE_FORMAT` 仍为 1，不改格式；老存档（v1.9）读入须懒种子补齐，不得丢档。
> 本规格所有定案值由系统组按设计稿推荐值定（用户已授权往后 20 个版本由主 agent 决定），
> 代码组按此执行，不必再上报；与设计稿冲突处以本规格 §9「定案裁决」为准。

---

## 0. 一句话：本批做什么、不做什么

**做**：把 8 家详细店（+ 玩家新开店）的后厨与前厅从「`staff` 一个数字、厨师 =
`staff×0.3` 公式派生、出餐恒 8 分钟」换成「岗位个体 + 技能 × 疲劳算出餐时长 +
店长目标规划 + 区域经理目标规划事件化 + `deptTick` 六条规则事件订阅迁移」。
出餐慢 → 等待长 → 流失 / 差评的链第一次是真因果：慢的每一分钟都能追到某位
厨师某次制作、某次轮休没排上。

**不做**（见 §8）：聚合店不建岗位个体（只记班次汇总）；门店员工不进 `EMP` 花名册；
关键人物 AI 只留接口（`llmNarrate` 钩子不变）；不改门店基础数据结构；
不改 `settleDay` 人工口径（`staff × ¥150/天` 累计进发薪单据，不进利润）。

**关键设计裁决（先读，再开工）**：

1. **不新增逐单事件**。厨师接单与制作完成不另起事件种：接单信息写进已有
   `cust.order` 事件的 `payload`（`{chefId, cookMin, fatigueAtAssign}`），
   完成信息写进已有 `cust.pay` 事件的 `payload`（`{fulfilMin, cookMin, chefId}`）。
   逐单新增事件每天约 +3,800 条，会把 Tier B（7 天 / 120,000 条上限）从阶段 2 的
   约 11,200 条/日推到约 15,000 条/日、7 天约 105,000 条，离上限太近。
   本批新增事件只有稀疏种：`store.kitchen.slow`（仅出餐 ≥16 分钟的单）、
   `emp.rest.start/end`、`emp.plan.*`、`emp.escalate`、`emp.daySummary`（见 §2.5）。
2. **制作时长与出餐时长是两个量，不许混用**。`cookMin` = 厨师动手做一道菜的时间
   （§2.3 公式，约 4–15 分钟）；`fulfilMin` = 下单 → 出餐可上菜的总时长
   （= 等厨师空闲 `queueWaitMin` + `cookMin`）。口碑域的出餐慢线（16 分钟，
   `CUST_IMPACT_SLOW_COOK_MIN`）与配送的出餐慢线（15 分钟，`_cookMin >= 15`）
   读的量不同（见 §2.3 末尾对照表），两条线的值与阈值一字不动，只换输入来源。
3. **厨师个体不改变厨房容量口径**。`capCook = 厨师数 × 2`（`_storeCfg` 现行口径）
   仍是唯一的厨房并行上限；每位厨师最多同时做 2 单（与 `capCook` 自洽）。
   个体化只决定「这单谁做、做多久」，不决定「同时能做几单」。
4. **店长与区域经理共用同一计划机制，不同层、不同节拍**。计划对象形状、
   目标队列、效用选目标、步骤逐个成 `emp.act` 事件四件套完全相同（§2.4）；
   差别只在节拍与存放处：店长每小时一步、计划存 `sim2.emp3.plans`（Tier B）；
   区域经理每天一步（`advancePlans` 现行节拍）、计划存 `LIFE.plans`（Tier A）。
   A/B/C 能力差异只改计划质量（步骤数、效果、是否升级），不改机制。
5. **`deptTick` 迁移是「触发源换成事件 + 日汇总」，不是「六条规则重写」**。
   六条规则的阈值、去重窗口、`_dirty/_flag` 语义、任务与审批的生成口径一字不动；
   变的是：规则不再由裸函数调用驱动，改由日汇总事件 `fin.daySummary`（`_onDayBoundary`
   内）与两条阈值穿越事件（`store.health.drop`）驱动（§4）。

---

## 1. 模块 / 文件清单

### 1.1 新增文件

| 文件 | 内容 | 备注 |
|---|---|---|
| `sandbox/employee/emp3.js` | **阶段 3 唯一新业务模块**。顶部集中参数表（§2 全表，一个地方改数）；岗位个体生成与懒种子（`emp3Ensure`）；厨师派单与出餐时长计算（`emp3AssignCook`）；疲劳演化与轮休（`emp3RestTick`）；店长目标规划（`emp3MgrTick`）；`EMP3` 对外对象与 `GAME.sel.emp3*` 薄代理；聚合店班次汇总 | 不直接往 `sim.js` / `life.js` 里堆大段；新逻辑全部进本文件。拼接时连同顶部常量块一起拼（AGENTS.md 规矩：只拼函数会报 `ReferenceError`）。就绪旗 `EMP3_READY`（`var`，仿 `CUST2_READY` / `CUST_READY` 教训：函数声明会提升、`var` 不会，守卫只认它） |
| `sandbox/employee/EMP3-SPLICE.md` | 拼接说明：拼入顺序（`store.js` → `ledger.js` → `customers.js` → `rivals.js` → `dishes.js` → `delivery.js` → `cust2.js` → `emp3.js` → `sim.js` → `life.js`）、常量块范围、就绪旗位置、冒烟步骤 | 集成组按此执行；本规格不写拼接代码 |
| `sandbox/tests/unit/sim2-stage3.test.js` | 验收映射全部用例（§6 逐条对应，含疲劳-出餐单调性、计划可追溯、确定性、性能门） | 见 §6；命名与 `sim2-stage2.test.js` 对齐 |
| `sandbox/tests/unit/emp3-invariants.test.js` | 参数与纯函数不变式：疲劳-时长单调性（属性）、派单守恒、轮休阈值边界、效用单调性（fast-check） | 与 `cust2-invariants.test.js` 同风格 |

### 1.2 修改文件（只改清单内的点，不动其余）

| 文件 | 改动点 | 禁止 |
|---|---|---|
| `sandbox/sim.js` | ① `_custTick`：接单时调 `emp3AssignCook`（`EMP3_READY` 时；未就绪回退 `cookMin=8`，见 §2.3）；制作完成时 chef 归队 / 疲劳结算；`cust.order` / `cust.pay` 的 `payload` 按 §2.5 扩字段（不新增事件种）；② `_onDayBoundary`：日界末尾调 `emp3DayClose(day-1)` 生成 `emp.daySummary`（Tier A）并滚动 `sim2.emp3.revHist`（§2.1）；`SIM.deptTick()` 调用点改为 `SIM._deptTickFromEvents(day)`（§4，`deptTick` 本身保留为薄别名）；③ `SIM.reset()`：清 `sim2.emp3` 运行时缓冲（防跨 reset 泄漏，与阶段 2 的 `SIM2.tierB` 清理同款）；④ `SIM.setSeed()`：清 emp3 RNG 流（与顾客流、天气流分开，见 §2.6） | 不改 `expectedTraffic` 公式与缓存键结构；不改 `settleDay`（人工 `laborC` 行、食材 `foodC` 行口径不变，§3）；不改 `_storeCfg` 容量口径（`chefs = max(1, round(staff×0.3))`、`capCook = chefs×2`、`qcap = max(4, round(seats×0.5))` 沿用）；不改 `_emitPay` / `_payAgg` / `SIM.schedule/runDue/dispatch` 与事件堆；不改 `_flowStep`（聚合计数回退路径） |
| `sandbox/ledger.js` | `sim2Ensure()`：补齐 `sim2.emp3` 子域缺省（§2.1 形状），老存档无此字段时补，不丢档；不改 `LEDGER/EVLOG/SIM2` 其余语义 | 不改 journal 上限 4000、Tier A 30 天、Tier B 7 天 / 120,000 条、sidecar 键 `twin_evlog_v1`；不改 `SIM2.nextSeq` |
| `sandbox/store.js` | `GAME.state.sim2` 字面量注释补 `emp3` 子域说明；`GAME.sel` 加薄代理 `emp3Count/emp3AvgFatigue/emp3CookAvgMin/emp3QueueWait`（只读委托，`EMP3` 未加载回退 0 / 空值，与 `sel.cust2*` 同款写法） | 不新增顶层域（`sim2.emp3` 已在 `sim2` 内，不另起 `GAME.state.emp3`）；不改 `sim2` 其余字段；不把门店员工写进 `GAME.state.employees`（§8） |
| `sandbox/save.js` | **原则上不动**。`GAME.state.sim2` 整体克隆已自动带走 `sim2.emp3`；恢复段 `②j` 已有 `g.sim2` 整体恢复。只做一处核对：恢复后若 `sim2.emp3` 缺字段，由 `emp3Ensure()` 在首次调用时补齐（与 `cust2Ensure` 同款手法），不在 save.js 里手写字段级补齐 | 不改 `TWIN_SAVE_FORMAT`（仍为 1）、不改 `twin_save_v1` 键、不把 Tier B 写进主存档 |
| `sandbox/life.js` | ① `decideAndAct`：只建计划 + 发 `emp.plan.created`（Tier A），诊断文本仍走 `llmNarrate('diag')` 模板（关键人物 AI 只留接口，§8）；② `advancePlans`：每执行一步发一个 `emp.act` 事件（Tier A，§2.4）；③ `lifeDayTick` §4（趋势处理）：有待处理升级（`sim2.emp3.escalations` 非空）时优先消费升级、不再走 `senseStoreDecline` 的轮值挑店；无升级时 `senseStoreDecline` 保留为回退；④ `regionalMgrFor` 不动 | 不改 A/B/C 步骤表与效果数（§2.4 表格 verbatim）；不改 `computeIntent` / `lifeAttrition` / `lifeDayTick` §1–§3（身心演化、发薪、休假）；不改 `LIFE.plans` 对象形状（只加 `goalKind` / `goalScore` 两个字段，见 §2.4）；不接真实大模型调用 |
| `sandbox/customer/customers.js` | ① `_custDayStep` 的信号源优先级：`cookAvg` 优先读 `sim2.emp3.dayStats[endedDay][storeId].cookAvgMin`（有则用，全渠道下单→出餐均值），无则回退现行 `_custCookAvgMin`（配送订单时间线，§3.4）；② `CUST_IMPACT` / `repFactor` / 阈值一字不动 | 不改 `CUST_IMPACT` 矩阵值、不改 `repFactor` 公式、不改 `k=0.03/0.10`、时滞、宽容垫 0.5、钳制；不改 `CUST_IMPACT_SLOW_COOK_MIN = 16` 与 `CUST_IMPACT_QUEUE_RATE = 0.12`；不由逐客事件直接调 `CUST.addImpulse`（日级冲击一天一店一次，§3.4） |
| `sandbox/delivery.js` | **只加一处守卫**：订单创建（`delivery.js:382-383` 附近）时，若订单已带 `emp3` 算好的 `_cookMin`（`o._emp3Cook === true`），跳过本地 `cookEst` 重算与 `kitchenPrepFactor` 再乘（防双乘，§2.3）；其余不动 | 不改订单状态机、不改派单打分、不改成本核算、不改 `_cookMin >= 15` 的三处扣分 / 异常线（§3.2 表）；不改 `delivSignFromFlow` 单点入现金 |
| `sandbox/talent.js` | **不动**。`deptEffLive` / `deptAttrition` / `deptAvgAbility` 只读；门店员工个体不参与部门效率计算（§3.5） | 不把 emp3 人数、技能、疲劳算进任何 `dept*` selector；不改 `deptEffLive` 公式 |
| `sandbox/tests/unit/sim2-shadow.js` | 加 `createEmp3World(seed)`：在 `createCustWorld` 基础上再加载 `employee/emp3.js`（顺序同拼接顺序），并 `SIM.reset()` 后 `emp3Ensure()`；`shadowCheckLastSettle` 不改口径 | 不改影子对账口径本身；不把影子双跑做成生产双引擎 |

### 1.3 不碰的文件（写死，防顺手改）

`twin.html`（集成组拼版，系统组 / 代码组不直接改）、`save.js` 除 §1.2 外、
`ledger.js` 除 `sim2Ensure` 补齐外、`store.js` 除 §1.2 外、手机游戏仓库（V23 已封存）、
`finance/` 十文件、`bank/`、`credit/`、`capital/`、`dish/dishes.js`（只读，见 §3.3）、
`competition/rivals.js`（只读）、`citystats.js` 全文、`kitchen/kitchen.js`
（`kitchenPrepFactor` 只读，见 §2.3）。

---

## 2. 集中参数表（全部数值参数，一处定案）

> 位置：`sandbox/employee/emp3.js` 顶部 `EMP3_*` 常量区。以后改数只改这里，
> 不许把数字散进函数体。表中「来源」栏写清每一项是沿用已定案值、设计稿推荐值，
> 还是本规格新定案（新定案值由系统组按推荐值定，已定）。

### 2.1 状态形状（`GAME.state.sim2.emp3`，懒种子补齐）

```js
sim2.emp3 = {
  seeded: false,          // emp3Ensure() 置 true；老存档无此域时补齐
  rngState: 0,            // 员工 RNG 流状态（种子派生，见 §2.6；不存 Math.random）
  staff: {},              // storeId -> [emp3, ...]（岗位个体，见下）
  plans: [],              // 店长计划（LIFE.plans 同形，见 §2.4；近 30 天滚动）
  escalations: [],        // 待处理升级队列 [{storeId, goalKind, score, day}]（先进先出）
  dayStats: {},           // day -> storeId -> { cookSumMin, cookN, fulfilSumMin, fulfilN,
                          //   slowOrders, restShifts, avgFatigue, lostByWait }
                          // 只留近 7 天（与 Tier B 窗口对齐），日界滚动
  revHist: {},            // storeId -> [revC, ...] 近 7 天每店日营收（分，settleDay 回填，
                          //   供区域经理算 3 日下滑率，见 §2.4）
  daySummaryDone: -1,     // 已生成 emp.daySummary 的日期（日界去重）
  agg: {},                // aggId -> { staff, avgFatigue } 班次汇总（§2.7）
  _day: -1                // 日推进幂等基线（仿 custState()._day / sim2.cust._day）
}
```

岗位个体对象（字面量一次建好全部字段，不运行时加属性，仿阶段 2 池对象教训）：

```js
{ id,                    // 'emp3_<storeId>_<role><nn>'，如 'emp3_1_chef03'
  storeId, role,         // 'chef' | 'server' | 'cashier' | 'manager'
  name,                  // 岗位牌号，如 '厨师 03'；不编个人姓名（见 §2.2）
  skill,                 // 技能 40–95（厨师）；服务员/收银 40–90；店长 70–95
  fatigue,               // 疲劳连续量 0–100（§2.3）
  state,                 // 'idle' | 'cooking' | 'serving' | 'cashiering' | 'resting'
                         // 待命 / 制作 / 上菜 / 收银 / 休息（§0 与任务书状态机一一对应：
                         // 接单是动作不是状态，'cooking' 覆盖接单+制作）
  activeOrders,          // 当前在手单数（厨师 0–2，与 capCook 自洽；其余岗位 0–1）
  dishesDone,            // 当日完成单数（日界清零，供疲劳结算与 dayStats 对账）
  seq }                  // 生成序号（同店内唯一递增，供确定性排序与减员口径）
```

`flowState` 不新增字段：厨房在制品仍读 `flowState.toCook/cooking`（现行口径）；
厨师个体状态与 `flowState` 的关系是「个体是 `cooking` 计数的原因，不是第二份计数」
（对账：`Σ 同店 chef.activeOrders == flowState.cooking`，§6 用例 A5）。

### 2.2 生成规则（按店 `staff` 数生成，约 80 人）

| 参数 | 定案值 | 来源 / 说明 |
|---|---|---|
| 生成时机 | `emp3Ensure()` 首次调用时按 `GAME.state.stores.list`（详细店）逐店生成；玩家新开店并入 `stores.list` 后，下一次 `emp3EnsureStore(store)` 补生成（与阶段 2「新开店自动详细化」同口径）；`store.staff` 变化时同店差量调整（见下） | 新定案。生成是确定性的：同一种子 + 同一门店表 → 同一批人（§6 D1） |
| 岗位配比（按店 `staff` 切分，和恒等于 `staff`） | 店长 1 人；厨师 `max(1, round(staff × 0.3))`（与 `_storeCfg` 的 `chefs` 公式**同一表达式**，两处数必须相等）；收银 `max(1, round(staff × 0.15))`；其余全为服务员 | 新定案。厨师数与 `_storeCfg` 同式是硬约束（§0 裁决 3）：`capCook` 不变、派单池与容量口径不错位。例：`staff=10` → 店长 1 + 厨师 3 + 收银 2（`round(1.5)=2`）+ 服务员 4 = 10 人 |
| 总人数 | `Σ 各详细店 staff`，设计稿口径约 80 人（8 家店 × 约 10 人/店）。本规格不断言 80 这个死数，断言「每店人数 == 该店 `staff`、全量 == Σ`staff`」（§6 A1）；`staff` 改了人数跟着改 | SIMV2 §10 拍板题 5（约 80 人） |
| 技能种子 | 厨师 `skill = 45 + floor(rng × 46)`（45–90）；店长 `70 + floor(rng × 26)`（70–95）；服务员 / 收银 `40 + floor(rng × 51)`（40–90）。`rng` 取员工 RNG 流（§2.6），按店、按 `seq` 固定顺序取数 | 新定案。店长技能下限 70 与 life.js 区域经理 B 档线（70）同值，店长与区域经理的能力尺度对齐 |
| 疲劳初值 | `fatigue = 25 + floor(rng × 16)`（25–40，技能抽完后继续同一流取数） | 新定案。初值不在 0：开业首日即有个体差异可观测；也不在高位：首日即大面积轮休是假信号 |
| 姓名 | `name` 只写岗位牌号（「厨师 03」「服务员 02」「收银 01」「店长」），不编个人姓名、不复用 `EMP` 花名册姓名（防与总部 188 人重名串线）。以后如需真名，另立人名池，本批不做 | 新定案。界面展示同样只写岗位牌号（§5） |
| 编制变化 | `staff` 增加：按 `seq` 续号追加（岗位按配比补齐，厨师优先补到 `round(staff×0.3)`）；`staff` 减少：先减服务员（`seq` 最大者先走），再减收银，厨师与店长不减（厨师减了会动 `capCook`，店长每店恒 1）。减员只发生在 `emp3EnsureStore` 的差量调整里，不另设离职事件 | 新定案。厨师数恒等于 `_storeCfg` 的 `chefs`，是减员口径的红线 |
| 存放位置 | 只在 `sim2.emp3.staff`；**不进 `EMP` 花名册**（`GAME.state.employees.list` 188 人不变）、不进 `GAME.sel.totalStaff()`、不进 `deptEffLive` 的输入（§3.5） | SIMV2 §3.3「不做」原文；任务书 §1/§8 |
| 薪资汇总口径 | 与 `GAME.sel` 对齐的方式是**不另算**：门店人工仍走 `settleDay` 的 `laborC = staff × ¥150/天`（§3.1），emp3 不产生第二份人工数。`GAME.sel.laborCostByDept`（总部部门月薪资）与 emp3 无关；门店人力成本的唯一读口径仍是 `settleDay` 返回的 `labor` / `SIM.payroll.storeAccruedC` | DATA-ARCHITECTURE §1（月人力成本 = 总部 188 人薪资之和）；SIMV2 §2.3（门店人工走发薪单据） |

### 2.3 因果出餐（核心公式）

> 阶段 2 留下的口子：`_custTick` 里 `cookMin = 8` 写死（`sim.js:1562`、`cust2.js` 同款），
> 厨师只以 `_storeCfg` 的 `capCook` 容量存在。本批把 8 换成厨师算出的数，
> 其余状态机时长（点单 3 / 上菜 1 / 用餐 35 / 配送 20 / 结账 1）一字不动。

| 参数 | 定案值 | 来源 / 说明 |
|---|---|---|
| 基础菜品时长 `EMP3_BASE_COOK_MIN` | 8 分钟 | 沿用。阶段 2 恒值、`delivery.js:348/382` 的 `cookEst` 起点、`_custTick` 现行值，三处同源同值 |
| 菜品因子 | 本批恒 1.0。`dishes.js`（v1.9 勘察）没有逐菜制作时长字段，不许现编逐菜时长表；以后菜品域加了 `dish.cookMin` 字段，公式改为 `base = dish.cookMin ?? 8`，本批先留接口位、不实现 | 新定案（§9 裁决 3）。`dishMenuFactor` 管「多少人想吃」（需求侧），与制作时长无关，两者不许互乘 |
| 技能系数 `skillF(skill)` | `clamp(1.30 − 0.006 × skill, 0.70, 1.10)`。技能 95 → 0.73；技能 70 → 0.88；技能 50 → 1.00；技能 40 → 1.06 | 新定案。技能 50 为中位 1.00 的锚点；最强与最弱厨师同疲劳下做同一道菜，时长比约 1.45 倍（1.06 / 0.73） |
| 疲劳系数 `fatigueF(fatigue)` | `1 + 0.008 × fatigue`。疲劳 0 → 1.00；疲劳 50 → 1.40；疲劳 100 → 1.80 | 新定案。疲劳 100 的厨师比满血时慢 80%；与技能系数相乘后 `cookMin` 极差约 4.0–15.3 分钟（见下），恰好让配送 15 分钟线在极端组合下可达（§3.2） |
| 中央厨房因子 `kitchenPrepF` | `GAME.sel.kitchenPrepFactor(storeId)`（现成，`kitchen.js:377`：`1 − 0.28 × 预处理段销量占比 × …`，下限 0.72）。只乘一次，且只乘在这里（§1.2 delivery.js 守卫） | 沿用 KITCHEN-DESIGN §4.3：因子下限 0.72、只注入制作时长一处、不进 `expectedTraffic`、不进评分公式本身 |
| 制作时长公式 | `cookMin = clamp(round1(8 × skillF × fatigueF × kitchenPrepF), 3, 18)`（`round1` = 保留 1 位小数；上下限 3 / 18 分钟与 delivery `cookEst` 的 8–18 区间同界） | 新定案。例：技能 70、疲劳 40、半成品因子 0.85 → `8 × 0.88 × 1.32 × 0.85 ≈ 7.9` 分钟；技能 40、疲劳 100、无半成品 → `8 × 1.06 × 1.80 × 1.0 ≈ 15.3` 分钟 |
| 派单规则 `emp3AssignCook(order)` | 在 `toCook → cooking` 的转移点执行（只在 `cnt.cooking < capCook` 放行时）：候选 = 同店 `state == 'idle' 或 'cooking'` 且 `activeOrders < 2` 的厨师；分数 `score = skill − 0.5 × fatigue`，取最高分；平分取 `seq` 最小。派单后该厨师 `activeOrders += 1`，`state = 'cooking'`；`cookMin` 按**派单瞬间**的技能与疲劳算定并写入订单（中途疲劳变化不改已算定的 `cookMin`，防同一单时长中途漂移） | 新定案。分数里疲劳权重 0.5：技能差 10 分 ≈ 疲劳差 20 点，忙时优先派体力好的厨师；`activeOrders < 2` 与 `capCook = chefs × 2` 自洽（§0 裁决 3） |
| 出餐总时长 `fulfilMin` | `fulfilMin = queueWaitMin + cookMin`。`queueWaitMin` = 订单从 `cust.order` 到被派单（进 `cooking`）的等待分钟（5 分钟步进内按切片累计，精度 0.1 分钟）；`cookMin` 为上行算定值。订单出餐（`cooking → ready`）时结算并累计进 `dayStats` | 新定案。这是口碑慢线的输入（下行），不是 `cookMin` 本身 |
| 服务员 / 收银时长 | 上菜 `serveMin = 1 + fatigue / 100`（1–2 分钟，服务员派单同款分数制，不阻塞：无空闲服务员时订单在 `ready` 等待，不新增容量关口）；收银 `payMin = 1` 分钟恒定（收银疲劳只记、不影响时长，本批不做收银排队） | 新定案。服务员与收银**不设容量关口**：厨房是唯一的履约瓶颈（`capCook`），前厅只影响时长不影响吞吐，防引入第二套容量口径与 `_storeCfg` 打架 |
| 疲劳累积 | 每完成 1 单：厨师 `+2.0`；服务员每上 1 单 `+0.5`；收银每结 1 单 `+0.3`。疲劳上限 100（钳制）；疲劳只在工作事件里加，不按时间自然涨（待命不涨疲劳） | 新定案。厨师日均约 60–80 单 → 日增约 120–160 点，不靠轮休一天即顶满，轮休机制必须真实工作（§2.4） |
| 疲劳恢复 | `resting` 状态：每 5 分钟切片 `−6`（即 `−1.2/分钟`）；日界（打烊后）：全体 `fatigue = max(0, fatigue − 40)`（过夜休息）；`idle` 待命不恢复（待命不是休息，防站着回满） | 新定案。70 → 30 的一次轮休约需 35 分钟（40 点 ÷ 1.2），与午市长度（120 分钟）可比，轮休是真取舍 |
| 轮休阈值 | `EMP3_REST_AT = 70`（疲劳 ≥70 且同店有别的厨师可顶（`activeOrders < 2` 的厨师 ≥1）时，当前单做完后转 `resting`）；`EMP3_REST_UNTIL = 30`（疲劳 ≤30 时自动回 `idle`）。店长可手动提前召回（§2.4「加派」动作，召回时疲劳 `+5` 一次性） | 新定案。70/30 回滞区间防 69↔70 来回横跳；召回 +5 是召回的代价，不是免费人力 |
| 慢单信号 | 订单 `fulfilMin >= 16` 时发 `store.kitchen.slow`（Tier B，§2.5），并计 `dayStats.slowOrders += 1`。16 与 `CUST_IMPACT_SLOW_COOK_MIN` 同值同线 | 沿用。慢单是稀疏事件（不是每单都发），Tier B 压力见 §2.5 体积账 |

**两条出餐慢线的对照（代码组核对用，值一字不动，只换输入）**：

| 线 | 阈值（不动） | 阶段 2 输入 | 阶段 3 输入 | 后果（不动） |
|---|---|---|---|---|
| 口碑出餐慢 `slowCook`（`customers.js:591`） | 当日均出餐 `>= 16` 分钟 | `_custCookAvgMin`（配送订单时间线 `placed → cooked`，仅外卖单） | `dayStats.cookAvgMin`（全渠道 `fulfilMin` 均值，优先）；无 emp3 数据时回退 `_custCookAvgMin`（§3.4） | `CUST_IMPACT.slowCook` 行（上班族 −4 / 学生 −1 / 家庭 −1 / 游客 −2），一天一店一次 |
| 配送出餐慢（`delivery.js:484/621/765`） | 单 ` _cookMin >= 15` 分钟 | `cookEst = 8 + min(10, 在制单数 × 2)`（公式，无厨师个体） | `cookMin`（厨师公式，§2.3；`kitchenPrepF` 已含在内，delivery 不再重乘） | 订单扣 1 分；异常率 `×1.5`；`cook_delay` 异常、后续环节跟着晚 |

### 2.4 店长 / 区域经理目标规划（同一机制）

> 现状（life.js:166 `decideAndAct`）：区域经理按能力 A/B/C 分档建固定步骤序列，
> `advancePlans` 每天推一步、完成时结算效果；问题有三：① 挑哪家店是
> `senseStoreDecline` 的轮值伪随机（`(gDay×7+3) % 商店数`，`pct = 15 + (gDay%7)`，
> 不是真信号）；② 计划创建时诊断文本一次性写完，步骤执行过程无事件；
> ③ 店长角色不存在，门店现场无人做目标规划。本批三点全改，A/B/C 的步骤表与
> 效果数一字不动。

**计划对象形状**（店长计划与区域经理计划同形；区域经理的沿用 `LIFE.plans` 现有字段）：

```js
{ id, owner, store, storeId, pct, goalKind, goalScore, steps: [], ix: 0,
  status: '进行中' | '已完成' | '已升级' | '已放弃',
  kind: 'A' | 'B' | 'C', created, diag }
```

| 参数 | 定案值 | 来源 / 说明 |
|---|---|---|
| 目标队列（店长） | 三个常驻目标：`keepCook`（保出餐时效）、`cutLost`（控流失）、`clearBacklog`（处理积压）。目标常驻、不创建不销毁；每轮只选一个执行 | 新定案。SIMV2 §3.3 原文三目标，一字不改 |
| 目标效用（店长，每小时重算） | `U(keepCook) = 1.0 × clamp(avgFulfilMin今日 / 16, 0, 1.5)`；`U(cutLost) = 1.2 × clamp(lostRate今日 / 0.12, 0, 1.5)`；`U(clearBacklog) = 0.8 × clamp(toCook / capCook, 0, 2)`。输入全取实时 / 当日累计（`dayStats` + `flowState`）；选最高分，平分按 `cutLost > keepCook > clearBacklog` 的顺序取 | 新定案。分母 16 / 0.12 分别是口碑两条慢线 / 流失线（§2.3/§3.4），效用 1.0 即「已到口碑扣分线」；权重 1.2 让流失优先于出餐（流失是已发生的损失，出餐慢是进行中的风险） |
| 店长节拍 | 每小时一步（`_flowAll` 的整点切片触发 `emp3MgrTick`，8 店 × 24 次/日，每次 O(1)）；每店最多 1 个进行中计划；效用重算时若在途计划的目标效用 < 最优目标效用 × 0.3，发 `emp.plan.abandoned` 后切换（防死守过时目标） | 新定案。小时节拍：计划 2–4 步 = 2–4 小时完成，与午市 / 晚市长度可比；5 分钟节拍会让计划在 10–20 分钟内跑完，店长看起来像在抽搐 |
| 店长行动（目标 → 行动 → 步骤，步骤逐个成 `emp.act`） | `keepCook` → 「安排轮休」：步骤 [查看后厨排班， 让最累的厨师去休息， 盯住出餐速度]；`cutLost` → 「加派人手」：步骤 [查看门口排队， 叫回休息的厨师， 优先做等最久的单]；`clearBacklog` → 「调配人手」：步骤 [清点积压订单， 把后三单派给手最快的厨师， 核对出餐]。每步的真实效果就是步骤文字写的那个动作（轮休 / 召回 / 改派单），不另设数值加成——效果由疲劳与派单机制自然产生（§2.3），不许给步骤贴「+X% 出餐速度」类数值 | 新定案。步骤文案是游戏世界里的事（§5）；「效果由机制产生」是本批与 life.js 旧计划（完成时 `health +5`）的本质区别：店长计划不直接改 `health`，只改人力状态 |
| 改派单（`clearBacklog` 第 2 步） | 接下来 3 单的派单分数改为 `score = skill`（忽略疲劳，即「手最快优先」），用完 3 单恢复常规分数；改派标记写进这 3 单的 `cust.order` 事件 `payload.reassigned = true`（可查，不另起事件） | 新定案。3 单是定案值：足够让积压松动，不至于让疲劳机制长期失效 |
| 升级（店长 → 区域经理） | 若同一目标连续 2 个店长节拍（2 小时）效用仍 ≥1.0（即仍在口碑扣分线之上），店长发 `emp.escalate`（Tier A，`payload = {storeId, goalKind, score}`）并入 `sim2.emp3.escalations` 队列；升级后本店 24 小时内不再重复升级同一目标（`_flag` 同款去重，见 §4） | 新定案。2 小时 / 24 小时去重：升级是真求助，不是每小时刷屏 |
| 区域经理目标选择 | 候选 = 全部详细店；分数 `score(store) = 0.5 × max(0, 75 − health) + 30 × max(0, lostRate今日 − 0.12) + (有待处理升级 ? 10 : 0)`；选最高分；全 0 分时不建计划（经理闲着，不编问题）。`pct`（下滑率）= `revHist` 算出的真值：`round((1 − 近3日均营收 / 前3日均营收) × 100)`，钳 ≥0；前 3 日均值为 0 时不建计划 | 新定案。75 是 `_opsRule` 的诊断线（§4 同值）；`lostRate` 0.12 是口碑流失线；升级 +10 保证求助的店优先于只看数字的店；`pct` 不再是 `15 + (gDay%7)`（§9 裁决 1） |
| 区域经理计划（A/B/C，life.js:166-178 原文，一字不动） | A（`ability >= 85`）：6 步 [查看门店经营数据， 分析下滑原因（客流/竞品/排班）， 联系门店店长核对现场， 安排区域巡店， 提交经营改善方案， 向上级汇报]，完成 `health +5`（`con >= 78` 时 +6）、`reputation +3`、建执行任务（7 天后到期）；B（`70–84`）：4 步 [联系门店店长了解情况， 收集门店经营数据， 向上级寻求指导， 按指导执行改善]，完成 `health +2`、`reputation +1`；C（`< 70`）：1 步 [记录问题（未深入调查）]，`delay 2` 天后升级至运营总监接手（重建 A/B 计划），升级时 `health −3` | 沿用 life.js 现行值。**能力差异改为计划质量差异**（SIMV2 §3.3 原文）：A 步骤多、见效快、效果大；C 步骤少、拖延、升级——机制同一套，差异只在计划本身 |
| 区域经理节拍与事件 | 节拍不变：`advancePlans` 每天一步（life.js:185 现行）；新增：每执行一步发一个 `emp.act` 事件（Tier A，`payload = {planId, step, stepText, ix}`，`causeSeq` 指向上一步的 `emp.act` / 建计划事件）；建计划时发 `emp.plan.created`（Tier A）；完成时发 `emp.plan.completed`（Tier A，`payload` 含 `healthDelta`）；升级时发 `emp.plan.escalated`（Tier A）。`empTick` 里计划持有者的 `state`（巡店中 / 处理问题）口径不变 | 新定案。步骤事件链是 §8 阶段 3 第 2 条验收的直接证据（发现→分析→巡店→方案→上报逐步可查） |
| `llmNarrate` 钩子 | 不动。`diag` 文本仍走模板生成（life.js:147）；关键人物 AI 一期只留接口（拍板题 6），不接真实大模型调用，不新增调用点 | SIMV2 §10 拍板题 6 |
| 计划存放 | 店长计划：`sim2.emp3.plans`（近 30 天滚动，随主存档走）；区域经理计划：`LIFE.plans`（现行位置，不动）。两者形状相同、事件种相同（`emp.act` / `emp.plan.*`），只是存放处与节拍不同 | 新定案。店长计划不进 `LIFE.plans`：`LIFE.plans` 是总部管理层计划，门店层计划混进去会让 `empTick` 的 `planByOwner` 误把店长当总部员工调度 |

### 2.5 事件、日志分级与体积账

| 事件种 | 分级 | 触发 | `payload`（只存必要字段） |
|---|---|---|---|
| `cust.order`（已有，扩字段） | Tier B | 不变（阶段 2） | 增 `{chefId, cookMin, fatigueAtAssign, reassigned?}` |
| `cust.pay`（已有，扩字段） | Tier B | 不变（阶段 2） | 增 `{fulfilMin, cookMin, chefId}` |
| `store.kitchen.slow`（新增） | Tier B | 订单 `fulfilMin >= 16` 时 | `{chefId, fulfilMin, queueWaitMin, cookMin}` |
| `emp.rest.start` / `emp.rest.end`（新增） | Tier B | 轮休开始 / 结束（§2.3 阈值或店长动作） | `{empId, role, fatigue}` |
| `emp.act`（新增） | 店长：Tier B；区域经理：Tier A | 计划每执行一步 | `{planId, step, stepText, ix, goalKind?}` |
| `emp.plan.created` / `.completed` / `.abandoned` / `.escalated`（新增） | 店长：Tier B；区域经理：Tier A | 计划建 / 完成 / 放弃 / 升级 | `{planId, storeId, goalKind, kind?, healthDelta?}` |
| `emp.escalate`（新增） | Tier A | 店长升级（§2.4） | `{storeId, goalKind, score}` |
| `emp.daySummary`（新增） | Tier A | 日界，每店 1 条 | 当日 `dayStats[store]` 摘要（§2.1） |
| `store.health.drop`（新增，§4 用） | Tier A | `health` 跌破 75 / 70（穿越事件，带回滞重整，§4.1） | `{storeId, health, line}` |
| `fin.daySummary`（新增，§4 用） | Tier A | 日界，1 条 | 当日各店 `health` / 库存可用天数 / 部门预算执行率 / 可晋升人选快照（只记触发判断所需的数，不记全量） |

**体积账**（日增量，阶段 2 基线约 11,200 条/日）：`store.kitchen.slow` 约 ≤100 条/日
（慢单占比按午市实测估，超 5% 即触发 §6 F4 告警）；`emp.rest.*` 约 ≤80 条/日；
店长 `emp.act` 约 ≤100 条/日（8 店 × 24 节拍 ÷ 平均 2 步一切换，上限约 200 条）；
`emp.plan.*` / `emp.escalate` 约 ≤40 条/日；`emp.daySummary` 8 条/日；
`store.health.drop` 稀疏。合计新增约 ≤350 条/日 → 约 11,550 条/日，7 天约 81,000 条，
在 Tier B 120,000 条上限内，余量约 32%。**逐单事件零新增**（§0 裁决 1）是体积账成立的前提；
代码组自查：`grep -n "SIM._evB(" emp3.js` 不得出现逐单调用（只许上述稀疏种）。

### 2.6 RNG 流

员工专用流 `empRng`：种子 `hash(SIM.seed, storeId, seq)`（`_simRng` 同款 mulberry32，
不许 `Math.random`）；生成时（技能 / 疲劳初值）按店、按 `seq` 固定顺序取数；
运行时不再取数（派单、轮休、目标选择全是确定性比较，无随机项）。`SIM.setSeed()`
必须重置员工流；`rngState` 不进存档（`_simRng` 的闭包状态不可序列化，恢复后由
`SIM.seed + storeId + seq` 重派生，见 §7）。

### 2.7 聚合店班次汇总（不建个体）

`sim2.emp3.agg[aggId] = { staff, avgFatigue }`：`staff` 取聚合店记录的 `staff`
（`_aggGenDay` 现成）；`avgFatigue = clamp(round(25 + 50 × loadRatio), 0, 90)`，
`loadRatio = 当日批次订单总数 / 当日 expectedTraffic`（批次生成时算，随批次事件的
`snap` 一起记，不另起事件）。聚合店无厨师个体、无 `cookMin`、无 `fulfilMin`；
界面与回放不得把班次汇总表述成逐人状态（§5.4）。

---

## 3. 七系统契约核对表（按 SIMV2-DESIGN.md §5.2 逐条）

> 核对方法：每条写「保留方式 + 阶段 3 的改动点 + 回归用例」。契约专项测试
> 在 `sim2-stage1.test.js`「七系统契约专项」已有 5 项、阶段 2 追加 8 项，本批在
> `sim2-stage3.test.js` 里复用同一夹具追加，不另起夹具。

| # | 契约（§5.2 原文口径） | 阶段 3 保留方式 | 阶段 3 的咬合 / 改动 | 回归用例 |
|---|---|---|---|---|
| 1 | 竞争：系数乘入 `SIM.expectedTraffic`（下限 0.72）；收入侧 `priceFactor` 消费点（`sim.js` 结账两处语义）；`RIVALS.trafficFactor` 纯函数接口 | `expectedTraffic` 公式、缓存键、`f._expCompV` 子缓存一字不动；`_custTick` 结账仍用 `AVG_TICKET × rivalGetPriceFactor(store)`；`RIVALS.trafficFactor` 不调、不改 | 无咬合。员工系统不碰需求与选店；对手店无员工个体（对手店不是详细店） | S1/S2 契约用例（复跑） |
| 2 | 口碑：`CUST.repFactor(store)`（0.78–1.15）与竞争系数同点乘入；实时流量与午夜结算共用 `expectedTraffic` 的对账口径；排队流失信号（`flowState.lost`）由 SIM 在日界清零前转交 `CUST.addImpulse`（阶段 1 已落实） | `repFactor` 公式、缓存键（`repKey = round(repF×1000)`）不动；`_onDayBoundary` 开头的流失交接循环（流失率 >12% → `CUST.addImpulse(…, 'queue')`，pending 去重）不动 | **咬合**：① `cookAvg` 信号源优先读 `dayStats.cookAvgMin`（全渠道 `fulfilMin` 均值），回退 `_custCookAvgMin`（§3.4）；② `slowCook` / `queue` 日级冲击仍一天一店一次（§3.4 去重铁律）；③ 评价公式（阶段 2 §2.4：`waitPenalty = max(0, waitMin − 10) × 0.04`）不动——等待变长的后果经现有评价公式自然传导，不另设「疲劳差评」直通 | S1/S2 契约用例（复跑）+ S3 用例 E1（厨师疲劳 ↑ → `fulfilMin` ↑ → `cust.review` 星级 ↓、次日 `slowCook` 冲击触发） |
| 3 | 菜品：菜单系数在 `expectedTraffic` 与营销系数并列乘入；`settleDay` 的 `foodC` 并账行加菜品配方差额（与 `delivTakeFoodCost` 并列，整数分）；`dishDayTick` 按「刚结束那天」的真实结账数归属——V2 里结账数来自事件汇总，口径不变 | `expectedTraffic` 的 `menuF` 子缓存与 `menuVer` 键不动；`settleDay` 的 `foodC` 行不动；`dishDayTick` 仍挂 `GAME.on('time')`、仍读 `SIM.lastSettle` / `_payAgg` 的结账数；`DISH_PHASE2_TRAFFIC` 保持 `false` | **咬合**：菜品因子本批恒 1.0（§2.3，`dishes.js` 无逐菜时长字段）；`dishDayTick` 的归属输入仍是 `todayPaid` 计数（字段名不变），结账数不受厨师派单影响；厨房半成品因子 `kitchenPrepFactor` 只乘在 `cookMin` 里，不进 `dishMenuFactor`（KITCHEN §4.3 不双算声明） | S1/S2 契约用例（复跑）+ S3 用例 E2（试卖店选店加成不变；`dishDayTick` 归属数与 `Σ cust.pay` 逐分相等） |
| 4 | 银行：自订 `GAME.on('time')` 日界、逐日补跑、按合同 `lastInterestDay` 计息；与 op385 计息先后（op385 先、银行后）；不读 SIM 内部状态 | 不动 `bank.js`；阶段 3 不新增 `GAME.on('time')` 订阅（员工日界走 `SIM._onDayBoundary` 内的 `emp3DayClose`，不另订 `time` 事件，防订阅顺序漂移） | 无咬合。员工结账现金仍走 `settleDay` 的 `rev_store` 总账行进 `LEDGER`，银行读的仍是日界后的现金，不读员工个体状态 | S1 契约用例（复跑，`GAME.on('time')` 四系统日界标记推进） |
| 5 | 信用：日界巡查银行贷款与税务事实；`creditInvoiceCap` 只供读数、一期不回压 `SIM.calcTax`（V2 不动此约） | 不动 | 无咬合 | S1 契约用例（复跑） |
| 6 | 资本：与 SIM 同级、自订 `time` 日界、共用时间与种子口径；创始人薪酬挂 SIM 发薪链——V2 发薪单据生成时按 CAPITAL-SPLICE §2.5 的一行守卫调用接入，薪酬流水只记 capital 域、SIM 侧不另记（防双算） | 不动 `SIM.disbursePayroll` 与守卫行；员工系统不碰发薪；门店人工仍走 `settleDay` 的 `laborC` 累计进发薪单据（§3.1） | 无咬合。emp3 不产生工资单据、不调 `disbursePayroll` | S1 契约用例（复跑） |
| 7 | 估值：日界滞后一日读 `SIM.lastSettle` 采月度快照（`source:'live'`）——V2 的 `lastSettle` 必须继续产出同形状（`day/rev/profit/perStore`），数据源改为日结单汇总 | `SIM.lastSettle` 形状不动；`perStore` 元素仍含 `revC/profitC` 分字段 | 详细店 `perStore.revC` 的来源仍是逐客结账汇总（`_payAgg`），数值口径（整数分）不变；厨师个体不改变任何一单的金额（只改时长） | S1 契约用例（复跑）+ S3 用例 A3（`Σ cust.pay == Σ store.pay == revC`，厨师疲劳场景下仍逐分相等） |
| 8 | 配送契约：`deliveryTick` 挂 tick 推进、`delivSignFromFlow` 单点入现金、`delivTakeFoodCost` 结算并账——三点全保留，V2 只把其事件转发进 evlog、净现金日汇总进总账 | `SIM._advance` 末尾的 `deliveryTick(m)` 调用不动；`_custTick` 外卖结账仍走 `delivSignFromFlow(store, ticket)`，不另调 `_emitPay`（防双算）；`delivTakeFoodCost` 仍在 `settleDay` 的 `foodC` 行 | **咬合**：① 外卖单的 `_cookMin` 改由 `emp3AssignCook` 算定（§2.3），`delivery.js` 只加跳过重算的守卫（§1.2）；② `_cookMin >= 15` 的三处线（扣 1 分 / 异常率 ×1.5 / `cook_delay`）一字不动，触发率变化只做记录（§6 F4），不断言相等——制作时长从公式 8–18 分钟改为厨师公式 4.0–15.3 分钟，极端组合才到 15 分钟以上是预期内的口径变化，不是回归失败 | S1 契约用例（复跑，配送三接点函数存在）+ S3 用例 A4（外卖单 `delivSignFromFlow` 恰一次、堂食单 `_emitPay` 恰一次、无双算；`_emp3Cook` 守卫下 `kitchenPrepFactor` 恰乘一次） |

### 3.1 阶段 3 与三系统咬合的方式（用户原话：三系统互咬）

| 咬合线 | 机制（本批实现） | 不做的事 |
|---|---|---|
| 员工服务质量 → 顾客评价 / 流失（员工 × 顾客） | 两条既有通道传导，不新建通道：① 等待链：厨师疲劳 ↑ → `cookMin` ↑ → `fulfilMin` ↑ → 顾客 `waitMin` ↑ → 阶段 2 评价公式 `waitPenalty` 扣星、`patienceMin` 超限流失（`wait_timeout`）；② 日级口碑链：`dayStats.cookAvgMin >= 16` → 次日 `slowCook` 冲击（上班族 −4），`lostRate > 12%` → `queue` 冲击（§3.4 去重） | 不做「疲劳直接扣口碑」的逐单直通（评价只读等待时长，口碑只走日级目标值 + pending 时滞的老路，防高频抖动）；不改评价公式的系数 |
| 员工 × 菜品 | 厨房半成品因子 `kitchenPrepFactor` 缩短 `cookMin`（KITCHEN §4.3 原口径）；菜品因子本批恒 1.0（§2.3） | 不做逐菜制作时长表（§9 裁决 3）；不开 `DISH_PHASE2_TRAFFIC` |
| 员工 × 竞争 | 无直接咬合。竞争抢客改变的是到店量（阶段 2 选店），到店量改变厨房负荷，负荷改变疲劳——传导只走需求量，不走竞争系数；`RIVALS.trafficFactor` 不读员工状态 | 不把员工疲劳写进竞争系数；不对对手店建员工个体 |
| 员工 × 配送 | 外卖单制作时长改由厨师算（§3 表第 8 条）；配送的派单、成本、签收口径不动 | 不改配送订单状态机；不改骑手评分规则 |
| 员工 × 人力（talent.js） | 只读：店长技能下限 70 与区域经理 B 档线同值（§2.2）；区域经理 A/B/C 分档仍读 `EMP` 的 `ability`（总部花名册），不读 emp3 技能；`deptEffLive` 不读 emp3（§3.5） | 不把 emp3 算进部门效率、流失率、月人力成本；晋升提名（`_hrRule`，`potential 高 + perf >= 85`）只看总部 `EMP` |

### 3.2 `time` 日界订阅（契约第 4–7 条的时序）

- 阶段 3 **不新增** `GAME.on('time')` 订阅。员工日界只有两处：① `SIM._onDayBoundary`
  内末尾的 `emp3DayClose(day-1)`（生成 `emp.daySummary`、滚动 `dayStats`/`revHist`、
  疲劳过夜 −40、清 `dishesDone`）；② 口碑 / 菜品 / 银行 / 信用 / 资本 / 估值六个现有
  `GAME.on('time')` 订阅保持原样。
- 时序陷阱（阶段 2 §3.2 已勘察实证）：`SIM._advance` 跨午夜时先调 `SIM.data.setDay()`
  （经 `gDay` 代理 `emit('time')`，六个订阅先跑），**再**调 `SIM._onDayBoundary()`（结算昨日）。
  因此 `custDayTick(day)` 跑在 `settleDay(day-1)` 之前，它读的「刚结束那天」信号
  必须是 `dayStats[day-1]`（已累计完）而不是 `SIM.lastSettle`（当时还是旧值）。
  `emp3DayClose` 必须在 `custDayTick` 之后仍能读到 `dayStats[day-1]`——即
  `dayStats`（顾客域与员工域共用 `day` 键滚动）的清理不得放在 `emp3DayClose` 里清掉 `day-1`，
  清理只清 `day-8` 及更早；员工 `dayStats` 与顾客 `dayStats` 是两个子对象
  （`sim2.cust.dayStats` 与 `sim2.emp3.dayStats`），滚动各自负责，不许互相清。
- 快进多日（`tick(43200)`）时 `GAME.on('time')` 逐日触发，`custDayTick` / `dishDayTick` /
  `rivalDayTick` 的逐日补跑口径不变；`emp3` 的疲劳与轮休按切片推进，不走 `time` 订阅，不补跑。

### 3.3 菜品域接口（只读）

读：`dishState().menu/trials/_soldout/menuVer`、`dishById`、`dishMenuFactor`（仍由
`expectedTraffic` 调，不由 emp3 调）、`dishTakeFoodDeltaC`（仍在 `settleDay` 的 `foodC` 行）。
不写、不调 `dishDayTick`、不开 `DISH_PHASE2_TRAFFIC`。

### 3.4 口碑域信号交接（`slowCook` / `queue` 去重铁律）

- 现行已落实（阶段 1/2，`sim.js` `_onDayBoundary` 开头 + `customers.js:591`）：
  `flowState.lost / todayArrived > 12%` → 查 `custState().pending` 当日同店 `queue` 冲击去重
  → `CUST.addImpulse(storeId, null, null, null, 'queue')`；`cookAvg >= 16` →
  `CUST.addImpulse(storeId, null, null, null, 'slowCook')`。**本批不动这两段代码的触发逻辑**，
  只换 `cookAvg` 的输入精度：优先 `sim2.emp3.dayStats[endedDay][storeId].cookAvgMin`
  （全渠道 `fulfilMin` 均值），无员工日统计时回退现行 `_custCookAvgMin`
  （配送订单时间线，仅外卖单）。
- 去重铁律（阶段 2 §3.4 的延续）：同一店同一日，`queue` 冲击最多一条、`slowCook`
  冲击最多一条；`_onDayBoundary` 交接与 `_custDayStep` 内扫描是同一信号的两处读数，
  任一处发了另一处必须查 `pending` 去重。emp3 不直接调 `CUST.addImpulse`
  （逐单疲劳事件直接调就是第三处读数，见阶段 2 坑 ⑤）。
- 目标值信号线不变：出餐信号 `≤10 分钟 +6 / ≥16 分钟 −8 / 中间线性`
  （`customers.js:96-98`，`CUST_COOK_FAST_MIN = 10`、`CUST_COOK_SLOW_MIN = 16`），
  输入改读 `dayStats.cookAvgMin`（优先）后，信号值仍按同一线性公式算。

### 3.5 人力域接口（只读，不写）

读：`deptEffLive(d)`（公式 `30 + ability×0.5 + 编制比×22 + 负荷项 − 流失×1.0 +
(满意度−75)×0.05 + (精力−70)×0.03`，钳 50–98）、`deptAttrition(d)`、
`deptAvgAbility(d)`、`deptStaffed(d)`。emp3 不参与其中任何一项的输入：
门店员工不是总部部门编制（`DEPTS` 的 13 个中心），不进 `deptStaffed`、
不进 `deptLaborCost`、不进 `deptAvgWorkload`。区域经理的 `ability` 仍读总部
`EMP`（`life.js:166`），店长 `skill` 与区域经理 `ability` 是两个尺度的数，
不许直接比较（店长技能 70–95 只用于店内派单分数，不用于 A/B/C 分档）。

---

## 4. `deptTick` 六条协同规则迁移为事件订阅

> 现状（`sim.js:1775-1888`）：`SIM.deptTick()` 每天由 `_onDayBoundary` 裸调一次，
> 内部分六个函数 `_opsRule/_scmRule/_finRule/_hrRule/_qaRule/_projRule`，
> 每个函数自己扫状态（门店健康、库存天数、预算执行率、员工花名册、项目表），
> 去重靠 `_dirty(key, signal, days)`（信号不变且在去重期内跳过）与
> `_flag(key, days)`（触发后 N 天内不再触发）两层。迁移后六条规则的
> **阈值、去重窗口、生成口径一字不动**，变的是驱动方式与留痕。

### 4.1 信号事件定义（触发源）

| 规则 | 信号事件 | 信号生产者 | 触发条件（与现行 `if` 一字不改） |
|---|---|---|---|
| `_opsRule` 运营诊断 | `store.health.drop`（Tier A）+ 日汇总 `fin.daySummary` | `GAME.mut.stores.setHealth`（唯一写口径——健康变化的 choke 点，见下） | `health < 75`（被老板训过的店 7 天内放宽到 80，`immStoreScolded` 现行口径）；无未完成同名诊断任务（`XTASK` 含店名、`pr < 100`） |
| `_scmRule` 采购申请 | `fin.daySummary`（Tier A，日界 1 条） | `_onDayBoundary`（日汇总里含各库存行可用天数快照） | 库存可用天数 `< 5`；无同名待审批采购申请；金额 `max(1000, round(日用量 × 15 × 单价))`（`SIM._SCM_PRICE` 表不动） |
| `_finRule` 费用预测 | `fin.daySummary` | 同上（日汇总里含各部门预算执行率快照） | 执行率 `> 85%`（`exec = used + held / (budget×10000) × 100`）；「先收一收」的部门一周内跳过（`immBudgetHoldActive` 现行口径） |
| `_hrRule` 晋升考察 | `fin.daySummary` | 同上（日汇总里含可晋升人选快照：`potential 高 + perf >= 85 + 非总监`） | 每天最多 2 人；`_seenFeed(姓名 + ' 的晋升考察', 5)` 去重 |
| `_qaRule` 飞行检查 | `store.health.drop`（Tier A）+ 日汇总 | 同 `_opsRule` 的生产者 | `health < 70`；明日 9:00 排 `inspection` 事件 |
| `_projRule` 里程碑提醒 | `fin.daySummary` | 同上（日汇总里含 2 天内到期未完成项目） | `due − day` 在 `[0, 2]` 内；到期日 9:00 排 `milestone` 事件 |

**`store.health.drop` 的生产者**：健康字段的写入点收敛到 `GAME.mut.stores.setHealth`
（现行已有该方法；直接改 `store.health` 的调用点——`advancePlans` 的 `+5/+2/−3`、
`_custTick` 的健康变化等——本批逐个改成调 `mut.stores.setHealth`，调用点清单由
代码组在 `SIMV2-STAGE3-SPEC` 附录勘察索引里登记，漏一个就少一条穿越事件，
验收用例 P3 会抓）。穿越判定带回滞：跌破 75（或 70）时发一次；回升到阈值 +5
以上才重整（`health >= 80` 重整 75 线、`>= 75` 重整 70 线），防 74↔75 来回横跳刷事件。
`_dirty` 的信号值仍是健康数值本身（`'ops:' + storeId` 的 `signal = health`），
`_flag` 窗口仍是 7 天——穿越事件只决定「什么时候看」，不决定「发不发」。

### 4.2 调度（`SIM._deptTickFromEvents`）

```
_onDayBoundary(day):
  ... 结算昨日（settleDay）...
  生成 fin.daySummary（Tier A，含 §4.1 各规则所需的快照数）
  SIM._deptTickFromEvents(day):        // 替代原 SIM.deptTick() 调用点
    _opsRule(ev)   // 读当日 store.health.drop 事件 + 日汇总快照
    _scmRule(ev)   // 读日汇总库存快照
    _finRule(ev)   // 读日汇总预算快照
    _hrRule(ev)    // 读日汇总人选快照
    _qaRule(ev)    // 读当日 store.health.drop 事件 + 日汇总快照
    _projRule(ev)  // 读日汇总项目快照
  ... emp3DayClose / cust2DayClose ...
```

- 六个函数名保留（`SIM._opsRule` 等），签名改为 `(ev)`（`ev` = 当日信号事件表
  `{ healthDrops: [...], summary: fin.daySummary.payload }`）；函数体内
  「扫全量状态找信号」的循环改成「读 `ev` 里的快照」，判断、去重、生成任务/审批
  的代码一字不动。
- `SIM.deptTick()` 保留为薄别名（调 `SIM._deptTickFromEvents(SIM.day)`），老测试
  直接调 `SIM.deptTick()` 的仍过；新调度只走 `_deptTickFromEvents`。
- 每条规则触发时，除现行 `SIM.data.addTask / appr / schedule / say / log` 外，
  另发一个 Tier A 事件（`hq.task.created` / `hq.appr.created` / `hq.inspection.scheduled` /
  `hq.milestone.reminded`，`payload` 含规则名与触发信号值）：任务与审批的生成第一次
  留痕可查，`deptTick` 的去重语义（`_dirty/_flag`）本身不变。
- `_dirty` 的 `_sig` 与 `_flag` 的 `SIM.flags` 仍是运行时内存（不进存档，与现行一致）；
  存档恢复后首日六条规则按信号重算一遍（与现行恢复后行为一致，不许以「去重期内」
  为由跳过恢复后首日的真实信号——`_sig/_flags` 不进存档是现行口径，本批不动）。

### 4.3 迁移对照（逐条验收，见 §6 P 组）

| 规则 | 现行触发（V1） | 迁移后触发 | 不变的量 |
|---|---|---|---|
| ops | 日扫：`health < 75` + `_dirty 7d` + `_flag 7d` + 无同名任务 | `store.health.drop`（75 线）到达 **或** 日汇总快照 `health < 75`；判断与去重同左 | 阈值 75（训过 80）、任务名「门店经营诊断：X（健康 N 分）」、部门「运营管理中心」、到期 `day+3` |
| scm | 日扫：库存天数 `< 5` + `_dirty 7d` + `_flag 7d` + 无同名待审批 | 日汇总库存快照 `< 5`；判断与去重同左 | 15 天用量、价格表、金额下限 ¥1000、类型「采购申请」 |
| fin | 日扫：执行率 `> 85%` + `_dirty 7d` + `_flag 7d` | 日汇总预算快照 `> 85%`；判断与去重同左 | 85%、任务名「提交费用预测：X（预算执行率 N%）」、到期 `day+2` |
| hr | 日扫：`potential 高 + perf >= 85`，每天 ≤2 人 + `_dirty 30d` + `_seenFeed 5d` + `_flag 30d` | 日汇总人选快照；判断与去重同左 | 85（RUN-8：88→85）、每天 2 人、30 天 / 5 天窗口 |
| qa | 日扫：`health < 70` + `_dirty 7d` + `_flag 7d` | `store.health.drop`（70 线）到达 **或** 日汇总快照 `< 70`；判断与去重同左 | 70、明日 9:00 `inspection` 事件 |
| proj | 日扫：`due − day ∈ [0,2]` + `_flag 7d` | 日汇总项目快照；判断与去重同左 | 到期日 9:00 `milestone` 事件 |

---

## 5. 玩家可见面清单（界面只写游戏世界里的事）

> 落点：**不新增面板**。只深化现有两处：门店详情页、总部动态（`feedAdd`）。
> 界面文案禁令（用户 2026-12-02 长期规则 + `game_ui_copy_audit`）：
> 架构术语（三层架构、GOAP、Utility AI、决策引擎、规则引擎、状态机、LLM、
> 「由员工属性/部门关系/真实业务共同产生」类解释系统怎么实现的文案）、
> 功能清单式副标题、流程清单式副标题、「模型口径」「内部模型」「指挥中心」、
> 「工作台皮肤」一律不得进游戏界面；副标题 / 面包屑 / 空态文案逐条看，不只 grep 关键词。
> 本节的「」内文案为示例口径，界面组照此语气写，数字来自 `dayStats` / `emp.daySummary`，
> 不许现编。

### 5.1 门店详情页（每家详细店，不新增页签）

| 位置 | 玩家看到什么 | 数据来源 |
|---|---|---|
| 后厨行（现有「店内情况」深化） | 现在后厨几位厨师在做菜、几位在休息；今天平均一道菜做多久、客人平均等了多久；今天出餐超过 16 分钟的单有几单 | `sim2.emp3.staff` 实时状态 + `dayStats.cookAvgMin/fulfilMin/slowOrders`（当日累计） |
| 岗位行 | 每位厨师 / 服务员 / 收银的岗位牌号与当前状态（「在做菜」「在休息」「在上菜」），不展示技能分、疲劳值、派单分数（内部数不进界面） | `emp3.state`（只展示状态词，不展示数值） |
| 店长行 | 店长现在在忙什么（当前计划正在做的那一步，如「正在安排轮休」）；今天店里最忙的时候是哪一步 | `sim2.emp3.plans` 进行中计划的当前步骤（只写步骤文字，不写目标名、效用值） |
| 空态 | 没开业 / 停业整顿的店不展示后厨行，写「这家店今天没开门」；新开店首日写「开业第一天，后厨还在磨合」 | 状态字段现成 |

### 5.2 总部动态（`feedAdd`，只在两类情形发，防刷屏）

- 店长升级（`emp.escalate`）：「XX 店店长请区域经理来店里看看」（只发这一句，不写目标名与分数）。
- 区域经理计划完成（`emp.plan.completed`）：沿用现行 `advancePlans` 的两条
  `feedAdd`（A 方案已提交 / B 已按指导完成改善），不另发。
- 其余不发动态：店长每小时的步骤、厨师轮休、慢单都不发动态（事件里可查，界面不刷屏）。

### 5.3 不展示的东西（写死）

- 不展示逐人技能、疲劳值、派单分数、效用值、阈值（70/30）、目标名
  （`keepCook/cutLost/clearBacklog` 是代码内码，界面写步骤文字）。
- 不展示聚合店逐人状态（聚合店没有个体，只有班次汇总；写「今天班次正常」类
  汇总句，不许写「某位厨师」）。
- 不展示 `emp.act` 的事件链本身（事件链供测试与回放查，不上界面）；
  区域经理计划的 6 步在总部动态里只展示完成时的结论，不逐日展示每一步。

---

## 6. 验收映射（按 SIMV2-DESIGN.md §8 阶段 3，逐条对应测试用例）

> 测试文件：`sandbox/tests/unit/sim2-stage3.test.js`（新）+ `emp3-invariants.test.js`（新）。
> 夹具：`createEmp3World(seed)`（§1.2）。午市高峰剧本统一用工作日 11:00–13:00、
> 天河商圈（种子 42，`SIM.tick` 推进，与阶段 2 §6 同款注入方式：直接跑真实时钟，
> 不另造快进旁路）。
> 统计断言的显著性口径（与阶段 2 §6 同款）：分布偏移用「两组各跑 5 个种子，
> 偏移方向 5/5 一致且均值差 > 2 倍标准误」判定，不用单一种子的单次差值下结论。

### 6.1 §8 阶段 3 第 1 条：因果出餐（疲劳-出餐单调性 + 差评增多）

| 用例 | 断言 |
|---|---|
| F1 疲劳-出餐单调性（单元 / 属性） | 固定技能（70）与 `kitchenPrepF`（1.0），疲劳取 0 / 30 / 60 / 90：`cookMin` 单调不降（fast-check 任意疲劳值组合）；疲劳 0 → 90 时 `cookMin` 比值落在 1.6–1.8（公式：`(1+0.72)/(1+0) = 1.72`，容差 ±0.1）；技能 40 → 95（疲劳固定 40）时 `cookMin` 单调不升 |
| F2 同种子对照：疲劳 → 差评 | 两组同种子 42、同店同午市：对照组厨师疲劳初值 25–40（正常），实验组开局疲劳强制 85（`emp3` 种子后改数，测试内写死）。实验组当日 `fulfilMin` 均值比对照组高 ≥ 25%，`cust.review` 平均星级低 ≥ 0.3 星，`slowOrders`（`fulfilMin >= 16`）多 ≥ 3 单；5 个种子方向一致 |
| F3 轮休恢复 | 厨师疲劳 ≥70 时当前单做完后转 `resting`（`emp.rest.start` 事件存在）；休息 35 分钟后疲劳下降 ≥ 35 点（`−1.2/分钟 × 35 ≈ 42`，容差 −5）；疲劳 ≤30 时自动回 `idle`（`emp.rest.end` 事件存在）；`idle` 待命 1 小时疲劳不变（待命不恢复） |
| F4 慢单线不断言相等（记录项） | 配送 `_cookMin >= 15` 的触发次数、口碑 `slowCook` 触发天数在阶段 3 前后只做记录（预期：配送触发次数下降——制作时长从公式 8–18 分钟改为厨师公式 4.0–15.3 分钟；口碑触发以 `fulfilMin` 均值为准，方向不限）。记录值写入测试输出，不设通过 / 失败线（§3 表第 8 条的口径变化，不是回归失败） |
| F5 派单守恒 | 任一时刻：`Σ 同店 chef.activeOrders == flowState.cooking`（逐 5 分钟切片抽查）；每位厨师 `activeOrders ≤ 2`；无空闲厨师（`activeOrders < 2` 者为 0）时新单停留在 `toCook`，不凭空进 `cooking` |

### 6.2 §8 阶段 3 第 2 条：计划可追溯（`emp.act` 事件链完整）

| 用例 | 断言 |
|---|---|
| P1 区域经理处置链完整 | 注入某店连续 3 日营收下滑（`revHist` 构造：前 3 日均值 100、近 3 日均值 70，即 `pct = 30`）：区域经理建计划（`emp.plan.created`，Tier A，`pct == 30`），`advancePlans` 每天推一步，每步恰一个 `emp.act`（Tier A），`causeSeq` 链连通（发现→分析→巡店→方案→上报，A 档 6 步全在）；完成时 `emp.plan.completed` 含 `healthDelta == +5`（`con >= 78` 时 +6），`LIFE.plans` 状态为「已完成」 |
| P2 A/B/C 计划质量差异 | 同一问题（`pct = 30`）三种能力：A（`ability 90`）6 步、`health +5`；B（`ability 75`）4 步、`health +2`；C（`ability 60`）1 步、2 天后升级（`emp.plan.escalated`，运营总监接手重建计划）、升级时 `health −3`。三组步骤数与效果数与 life.js 现行值逐项相等 |
| P3 店长计划链 | 某店午市 `toCook / capCook >= 1.5`（积压）：1 小时内店长建 `clearBacklog` 计划（`emp.plan.created`，Tier B），步骤逐小时成 `emp.act`（Tier B，`causeSeq` 连通），第 2 步后接下来 3 单的 `cust.order.payload.reassigned == true`；计划完成后 `toCook` 回落（统计断言，5 种子方向一致） |
| P4 升级链 | 某店 `cutLost` 目标效用连续 2 小时 ≥1.0：店长发 `emp.escalate`（Tier A）并入 `escalations` 队列；次日 `lifeDayTick` 消费该升级、区域经理对**该店**建计划（不是轮值挑店）；同一目标 24 小时内不重复升级 |
| P5 目标选择不编问题 | 全部详细店 `health >= 75` 且 `lostRate <= 0.12` 且无升级时：区域经理不建计划（`LIFE.plans` 无新增）；`senseStoreDecline` 的轮值挑店在 `EMP3_READY` 时不触发（回退只在 emp3 未加载时启用） |

### 6.3 deptTick 迁移（§4 对照表逐条）

| 用例 | 断言 |
|---|---|
| D1 六规则等价 | 同种子同操作跑 7 天：迁移前后（`SIM.deptTick()` 别名 vs `_deptTickFromEvents`）生成的任务 / 审批 / 排程事件逐条一致（种类、店名、金额、到期日）；`_dirty/_flag` 的跳过计数（`SIM._perf.deptSkipped`）变化在 ±10% 内（触发源变了，去重语义不变） |
| D2 穿越事件 | 某店 `health` 从 80 人工调到 72（调 `mut.stores.setHealth`）：当日即发 `store.health.drop`（75 线），`_opsRule` 当日建诊断任务（不必等次日）；`health` 在 74↔76 来回改 3 次只发一次穿越事件（回滞重整：须回升到 80 才重整） |
| D3 去重不变 | 同一信号连续 3 天满足条件：`ops` 任务只建 1 次（7 天 `_flag`）；`hr` 同一人 30 天内只提名 1 次；`fin` 同部门 7 天内只发 1 次费用预测任务 |

### 6.4 确定性、性能、契约回归、存档（§8 阶段 5 与 §9 的阶段 3 相关项）

| 用例 | 断言 |
|---|---|
| T1 同种子重演一致 | 同种子（42）两次独立建世界、同样操作（`tick(1440)×3`）：`SIM2.tierB` 的 `emp.*` / `store.kitchen.slow` 事件序列（`seq/day/min/kind/storeId/causeSeq`）逐条一致；`dayStats` 逐值一致；现金 / 总账逐分一致 |
| T2 快进 ≡ 逐日推进 | 同种子：一次 `tick(43200)`（30 天）vs 30 次 `tick(1440)`：现金、累计营收 / 利润、总账（条数 / 淘汰累计 / 金额）、各店累计到店 / 流失 / `cookMin` 均值逐分一致（阶段 1/2 确定性用例的口径，扩到员工域） |
| T3 性能预算 | 68 店快进 1 天 ≤ 150ms（预热后 3 次中位数，`bench-sim.mjs` 同款世界 + cust2 + emp3 加载；基线：阶段 2 的 68 店快进 1 天实测待补——代码组先跑基线再定阶段 3 分项门，硬门是 150ms 总量）；emp3 分项（派单 + 疲劳 + 轮休 + 店长节拍）≤ 5ms/天（`SIM._perf` 内记 `emp3Ms` 分项）；1× 实时 5 分钟步均值 ≤ 1ms；单日 Tier B 事件 ≤ 15,000 条（§2.5 体积账：约 11,550 条/日）；主存档一年 ≤ 4MB（`emp.daySummary` 每店每天 1 条 Tier A，增量可忽略） |
| T4 契约回归 | `sim2-stage1.test.js`、`sim2-stage2.test.js` 全过（七系统契约专项原样过）；`customer-invariants.test.js`、`competition-invariants.test.js`、`dish-invariants.test.js`、`sim2-ledger.test.js`、`cust2-invariants.test.js` 全过；零 pageerror（冒烟沿用 `test-all.sh`） |
| T5 老存档读入 | v1.9 存档（无 `sim2.emp3`）读入：状态逐项一致（门店 / 员工 / 现金 / 审批 / 七系统域），`sim2.emp3` 懒种子补齐（`seeded=true`，`dayStats` 为空、**不凭空造历史出餐 / 疲劳**，疲劳初值 25–40 为种子值不是历史），推进 1 天后 `emp.daySummary` 从读入日起积累；`TWIN_SAVE_FORMAT` 仍为 1 |
| T6 零事件日 | 停业整顿店：需求基数 0、到店 0、结账 0、营收 0（与阶段 1/2 零事件日用例同口径）；厨师全员 `idle`、疲劳不涨（待命不涨疲劳）；商圈他店不受影响 |
| T7 生成与编制 | 每店人数 == 该店 `staff`；全量 == Σ`staff`；每店厨师数 == `max(1, round(staff×0.3))`（与 `_storeCfg` 的 `chefs` 相等）；店长每店恰 1 人；`staff` +2 后差量补齐、−2 后先减服务员（厨师与店长数不变） |
| T8 结算只吃结账事件 | 厨师疲劳场景下：详细店任一日 `Σ cust.pay 明细（Tier B 汇总，逐分）== Σ store.pay（_payAgg）== perStore.revC`（逐分）；`LEDGER.verify().ok` 全程为真；`SIM.lastSettle` 形状不变 |

### 6.5 员工 × 顾客咬合用例（§3.1 的验收）

| 用例 | 断言 |
|---|---|
| E1 疲劳伤口碑（分层） | 某店连续 3 天 `cookAvgMin >= 16`（厨师疲劳强制高位）：次日该店上班族层 `rep` 下降（`slowCook` 冲击 −4 经宽容垫与时滞摊开），学生层下降幅度小于上班族层（−1 vs −4）；家庭层不受 `slowCook` 行直接影响（矩阵 `slowCook` 家庭 −1，经目标值信号 8% 线另计——断言方向，不比绝对值） |
| E2 菜品归属不变 | 试卖店学生 / 游客到店占比上升（阶段 2 E2 复跑）；`dishDayTick` 归属数与 `Σ cust.pay` 逐分相等；`DISH_PHASE2_TRAFFIC` 仍为 `false` |
| E3 评价可解释 | 任一 `cust.review` 的星级与该顾客的 `waitMin` 负相关（回归斜率为负，5 种子一致）；评分 ≤2 的顾客当日必有 `waitMin > 10` 或 `priceFactor > 1` 之一（阶段 2 E4 复跑，员工域加入后仍成立） |

---

## 7. 既有基建缺口清单（给主 agent 的汇报口径）

> 结论先行：阶段 0/1/2 的基建**够用**，阶段 3 不需要等新基建；但有 5 处缺口
> 是阶段 3 必须自己补的（不是等别人补），另有 2 处是既有实现的小毛病，
> 代码组按 §7.2 处理。

### 7.1 阶段 3 必须自己补的缺口（5 项）

| # | 缺口 | 补法（本规格定） | 不许 |
|---|---|---|---|
| ① | **无门店岗位个体**：`store.staff` 只是一个数字，厨师 = `staff×0.3` 公式派生（SIMV2 §2-2 原文） | 新模块 `employee/emp3.js`，按 §2.2 生成（§6 T7 验收） | 不许把 emp3 写进 `EMP` 花名册；不许另建 `GAME.state` 顶层域 |
| ② | **出餐时长写死 8 分钟**：`_custTick` 的 `cookMin = 8`（`sim.js:1562`），`delivery.js:382` 的 `cookEst` 是无厨师公式 | `emp3AssignCook`（§2.3）+ delivery 一处守卫（§1.2）；未就绪回退 8 分钟 | 不许在 `_custTick` 里另写一套疲劳公式；公式只活在 emp3.js 顶部参数表 |
| ③ | **区域经理挑店是伪随机**：`senseStoreDecline` 轮值挑店、`pct = 15 + (gDay%7)`（life.js:153-159） | 升级队列优先 + 真信号打分 + `revHist` 算真 `pct`（§2.4）；`senseStoreDecline` 只留作 emp3 未加载时的回退 | 不许保留轮值挑店为主路径；不许编 `pct` |
| ④ | **无 `store.health.drop` 穿越事件**：健康字段多处直写（`advancePlans` 的 `+5/+2/−3` 等），无统一写口径 | 健康写入收敛到 `GAME.mut.stores.setHealth`（§4.1），穿越判定带回滞 | 不许为穿越事件另建健康快照表；不许改健康数值的口径（只改写入路径） |
| ⑤ | **无员工域测试夹具**：`createCustWorld` 不含 emp3 | `sim2-shadow.js` 加 `createEmp3World(seed)`（§1.2） | 不许在 `sim2-stage2.test.js` 里加 emp3 依赖（阶段 2 用例必须在无 emp3 时仍过） |

### 7.2 既有实现的小毛病（勘察发现，代码组顺手处理，不另立项）

| # | 问题 | 处理 |
|---|---|---|
| A | `SIM._tierB` 与 `SIM2.tierB` 的双份缓冲问题阶段 2 已收敛（`sim.js:146` 注释），但 `SIM.reset()` 是否同时清 `sim2.emp3` 的运行时缓冲（`plans` 进行中状态、`escalations`）须在 `reset()` 里一并处理，否则跨 reset（测试夹具每次建世界都调）会残留旧计划 | `SIM.reset()` 里清 `sim2.emp3.plans` 进行中项与 `escalations`（长度置 0，不重新赋值，保证引用方不丢），与阶段 2 的 Tier B 清理同款 |
| B | `delivery.js:348` 的 `cookEst`（制作预估，展示用）与 `:382` 的 `_cookMin`（实际制作时长）是两处同式计算；阶段 3 改了 `:382` 后，`:348` 的预估仍走旧公式，展示的预估等待与实际制作会脱节 | `:348` 的预估改读同一口径：有 emp3 时按当班厨师平均 `skillF × fatigueF` 估，无 emp3 时回退旧公式；只改预估展示，不改订单逻辑 |

---

## 8. 明确不在范围

| 不做 | 理由 / 替代 |
|---|---|
| 聚合店建岗位个体 | 只记班次汇总（§2.7：人数 / 平均疲劳）；全 68 店个体化实体数破 600，验收与存档都吃紧（SIMV2 §10 拍板题 5 原文） |
| 门店员工进 `EMP` 花名册 | 独立岗位实体，只在 `sim2.emp3` 域；编制 / 薪资汇总口径与 `GAME.sel` 对齐的方式是不另算（§2.2） |
| 关键人物 AI（真实大模型调用） | 一期只留接口：`llmNarrate` 模板钩子不变（拍板题 6）；二期再定接哪几个人物、什么频率 |
| 改门店基础数据结构 | `seats/staff/area/health` 字段沿用；不停业 / 装修状态的既有语义 |
| 改 `settleDay` 人工口径 | `laborC = staff × ¥150/天` 只累计进发薪单据，不进利润、不在结算扣现金（`sim.js:1334` 现行口径）；emp3 不产生第二份人工数 |
| 逐菜制作时长表 | `dishes.js` 无逐菜时长字段，本批菜品因子恒 1.0（§2.3）；以后菜品域加了字段再接（§9 裁决 3） |
| 服务员 / 收银容量关口 | 厨房 `capCook` 是唯一的履约瓶颈；前厅只影响时长不影响吞吐（§2.3） |
| 回放 UI（日内逐事件播放） | Tier B 事件只留 7 天供测试与对账用；回放 UI 是阶段 5 的事。本批只保证事件可查（`SIM2.tierB` 与 sidecar），不做播放界面 |
| 新增面板 / 页签 | 只深化门店详情页与总部动态（§5）；不新增任何面板 |
| 存档格式升级、云存档同步 Tier B | `format` 仍为 1；Tier B 不上云（ledger.js 文件头规格已定） |
| `expectedTraffic` 公式、缓存键、`settleDay`、`LEDGER` 科目、`SIM` 时钟语义（0/1/2/4 速、5 分钟步进） | 全部冻结，见 §1.2「禁止」列 |

---

## 9. 定案裁决（与设计稿不一致处，以本规格为准）

| # | 设计稿原文 | 本规格裁决 | 理由 |
|---|---|---|---|
| 1 | SIMV2 §3.3 / life.js:153：`senseStoreDecline` 轮值挑店、`pct = 15 + (gDay%7)` | 区域经理目标选择改为升级队列优先 + 真信号打分，`pct` 由 `revHist` 的近 3 日 / 前 3 日均营收算出；轮值挑店只留作 emp3 未加载时的回退 | 轮值挑店与 `pct` 编造违反「结果必须由事件产生」；`revHist` 是结算事件的真实汇总，不新增数据源 |
| 2 | SIMV2 §6 第 6 环：「当班厨师接单，制作时长由厨师技能 × 疲劳算出并写进事件」 | 接单信息写进已有 `cust.order` 事件的 `payload`，不新增逐单事件种；慢单（`fulfilMin >= 16`）才另发 `store.kitchen.slow` | 逐单新增事件每天约 +3,800 条，Tier B 7 天逼近 120,000 条上限（§2.5 体积账）；设计稿没给事件预算，本规格按预算裁 |
| 3 | SIMV2 §3.3：「基础菜品时长 × 技能系数 × 疲劳系数」 | 基础菜品时长本批恒 8 分钟（菜品因子 1.0），因 `dishes.js` 无逐菜时长字段；留 `dish.cookMin ?? 8` 接口位 | 不许现编逐菜时长表；8 分钟是阶段 2、delivery 三处同源的现行值 |
| 4 | SIMV2 §2.1 L5：`deptTick` 的信号扫描「改为订阅事件流 + 日汇总」 | 六条规则的驱动改为「日汇总事件 `fin.daySummary` + 两条阈值穿越事件 `store.health.drop`」，判断与去重代码一字不动；`SIM.deptTick()` 保留为薄别名 | 健康 / 库存 / 预算是状态不是事件，纯事件流驱动会逼着为每个状态造事件；日汇总 + 穿越事件是最小改动，规则本身零改 |
| 5 | SIMV2 §3.3：「店长目标规划……区域经理同步改造为同一机制」 | 同一机制的定义收窄为四件套相同（计划形状、目标队列、效用选目标、步骤逐个成 `emp.act`），节拍与存放处不同（店长每小时 / `sim2.emp3.plans`；区域经理每天 / `LIFE.plans`），效果归属不同（店长只改人力状态、不直接改 `health`；区域经理完成时改 `health`） | 店长直接改 `health` 会与区域经理的效果数打架、与 `settleDay` 的营收口径打架；店长的效果必须由疲劳与派单机制自然产生，否则又是公式改数 |
| 6 | SIMV2 §7 第二批：「阶段 3 的店长目标规划深化（先上岗位个体 + 因果出餐）」 | 第一批交付 = 岗位个体 + 因果出餐 + 店长目标规划 + 区域经理事件化 + `deptTick` 迁移（任务书口径）；深化项（店长多目标权重自调、跨店支援）放第二批 | 任务书明确五项全在本批；「深化」只指多目标权重自调与跨店支援，不指目标规划本身 |

---

## 10. 代码开发组最容易踩的坑（按危险程度排序）

1. **逐单新增事件 → Tier B 爆掉**。接单 / 制作完成不许另起事件种（§0 裁决 1）：
   信息写进已有 `cust.order` / `cust.pay` 的 `payload`。自查：`grep -n "SIM._evB(" emp3.js`
   只许出现 §2.5 表里的稀疏种（`store.kitchen.slow` / `emp.rest.*` / `emp.plan.*` / `emp.act`），
   不许出现逐单调用。
2. **`kitchenPrepFactor` 乘两遍**。`cookMin` 里已乘一次，`delivery.js:383` 必须跳过
   重乘（§1.2 守卫）。自查用例 A4：`kitchenPrepFactor` 在一单里恰乘一次
   （计数桩）；漏守卫会让半成品店出餐快两倍，`cookMin` 下限 0.72×0.72 失真。
3. **`cookMin` 与 `fulfilMin` 混用**。口碑 16 分钟线读 `fulfilMin` 均值
   （含等厨师空闲），配送 15 分钟线读 `cookMin`（制作本身）。把 `cookMin`
   喂进口碑线会让慢单永远触发不了（`cookMin` 上限 15.3 < 16）；把 `fulfilMin`
   喂进配送线会让扣分线在午市天天触发。自查用例 F4 的记录值。
4. **厨师数与 `_storeCfg` 的 `chefs` 错位**。生成配比的厨师公式必须与
   `_storeCfg` 同表达式（`max(1, round(staff×0.3))`）；减员时先减服务员，
   厨师与店长不减（§2.2）。错一位 `capCook` 就与派单池对不上，F5 守恒即失败。
5. **疲劳在待命时恢复**。`idle` 待命不恢复，只有 `resting` 恢复（§2.3）；
   待命恢复会让轮休机制失效（厨师站着就回满，70 线永远触发不了）。
   自查用例 F3 的「待命 1 小时疲劳不变」。
6. **口碑冲击双记**。emp3 不直接调 `CUST.addImpulse`；`slowCook` / `queue`
   只走日级两处读数（`_onDayBoundary` 交接 + `_custDayStep` 扫描），
   任一处发了另一处查 `pending` 去重（§3.4，去重铁律）。
7. **健康直写漏改**。`store.health` 的写入点收敛到 `mut.stores.setHealth`
   是穿越事件的前提；漏一个直写点，该点的健康变化就不产生 `store.health.drop`，
   `_opsRule` / `_qaRule` 就收不到信号。自查用例 D2。
8. **`Math.random` 与 `Date.now()` 进模拟**。员工 RNG 必须走 `empRng`
   （`_simRng` 派生），种子只来自 `SIM.seed + storeId + seq`；任何 `Math.random`
   都会让 T1/T2 确定性用例失败，且 `grep Math.random emp3.js` 应为 0
   （仿阶段 2 坑 ⑥）。
9. **池对象运行时加属性**。emp3 个体对象在字面量一次建好全部字段（§2.1），
   复用 / 生成时逐字段赋值；在推进循环里 `e.xxx = …` 加新属性会让 8 店 × 约 80 人
   掉进字典模式，快进耗时肉眼可见地涨（仿阶段 2 坑 ⑧）。
10. **日界时序**。`GAME.on('time')` 的订阅（`custDayTick` 等）跑在
    `SIM._onDayBoundary` 的结算之前（`setDay` 先 emit 再结算，§3.2）。
    `emp3DayClose` 不得清掉 `day-1` 的 `dayStats`（顾客域与员工域各自滚动，
    只清 `day-8` 及更早）；`revHist` 回填必须在 `settleDay` 之后（`perStore.revC`
    当时才有新值）。
11. **把 emp3 算进总部人力**。`GAME.sel.totalStaff()`（188 人）、`deptEffLive`、
    `deptLaborCost`、`_hrRule` 的晋升提名只读总部 `EMP`；emp3 人数、技能、疲劳
    不进任何一个总部 selector（§3.5）。算进去会让部门效率与月人力成本双算。
12. **拼接漏常量块**。`emp3.js` 顶部 `EMP3_*` 常量块必须随文件一起拼进 twin.html，
    只拼函数会在运行时报 `ReferenceError`，而页面其他部分仍能加载、错误不易察觉
    （AGENTS.md 2026-12-02 实测教训）。拼完须在浏览器里实际跑一次午市高峰验证，
    不只跑 Vitest。
13. **店长计划直接改 `health`**。店长计划的效果只许是人力状态变化
    （轮休 / 召回 / 改派单），不许写 `health += N`（§9 裁决 5）；直接改 `health`
    是公式改数，与 V2「结果必须由事件产生」打架，P3 用例会抓（`toCook` 回落必须
    由派单与疲劳变化解释，不由 `health` 跳变解释）。
14. **在 `rivals.js` / `dishes.js` / `talent.js` 里顺手「补」字段**。三文件本批只读
    （§1.2）；承接计数、试卖加成、部门效率以外的任何写入都属越界。

---

## 附：勘察索引（代码组核对用，行号为 2026-12-10 勘察时）

- `sim.js:44` `AVG_TICKET: 33`、`LABOR_PER_DAY: 150`、`FOOD_COST_RATE: 0.38`；
  `sim.js:158` `_evB`（Tier B 专写通道）；`sim.js:196` `_emitPay`；`sim.js:311` 附近
  `expectedTraffic`（缓存键：店 + 天 + 健康 + 三系数 + `menuVer`）；
  `sim.js:1314` `settleDay`（`laborC = staff × 150 × 100` 分累计进发薪单据，
  `foodC = rev×38% + delivTakeFoodCost + dishTakeFoodDeltaC`）；
  `sim.js:1368` `_storeCfg`（`chefs = max(1, round(staff×0.3))`、`capCook = chefs×2`、
  `qcap = max(4, round(seats×0.5))`）；`sim.js:1511` `_custTick`
  （`cookMin = 8` 写死、`c.cookMin = 8` 两处）；`sim.js:1742` `empTick`
  （总部 188 人 hourly 演化）；`sim.js:1775` `deptTick`（六条规则）；
  `sim.js:1020` `_onDayBoundary`（流失交接 → 结算 → `deptTick()` → `cust2DayClose`）。
- `ledger.js:67` `sim2Ensure`；`ledger.js:107` `SIM2.nextSeq`；
  `ledger.js:174` `LEDGER.post`；`ledger.js:203` `EVLOG.record`（Tier A）；
  `ledger.js:220` `recordTierB`（Tier B，7 天 / 120,000 条）。
- `store.js:54` `sim2` 字面量（`seqNext/snapMarks/aggSeeded/snapshots/ledgerSeeded`，
  `cust` 子域由 `cust2Ensure()` 懒种子）；`store.js:208` `sel.cust2*` 薄代理同款写法。
- `save.js:91` `TWIN_SAVE_FORMAT = 1`；`save.js:477` 恢复段 ②j（`evlog` / `sim2` 整体恢复）；
  `save.js:595` Tier B sidecar（`twin_evlog_v1`）。
- `life.js:140` `computeIntent`；`life.js:147` `llmNarrate`（关键人物 AI 接口，模板）；
  `life.js:153` `senseStoreDecline`（轮值挑店，`pct = 15 + (gDay%7)`，本批退役为主路径）；
  `life.js:161` `regionalMgrFor`；`life.js:166` `decideAndAct`（A 6 步 / B 4 步 / C 1 步 + delay 2，
  效果 `health +5(+1)/+2/−3`、`reputation +3/+1`）；`life.js:185` `advancePlans`（每天一步）；
  `life.js:229` `lifeDayTick`（§1 身心演化、§2 发薪读单据、§3 休假、§4 趋势处理）。
- `talent.js:67` `deptAttrition`；`talent.js:73` `deptEffLive`
  （`30 + ability×0.5 + 编制比×22 + 负荷项 − 流失×1.0 + (满意度−75)×0.05 + (精力−70)×0.03`，钳 50–98）。
- `customer/cust2.js`：`cookMin = 8`（阶段 2 恒值）；耐心表（上班族 10 / 学生 15 / 家庭 18 / 游客 25）；
  评价公式（`waitPenalty = max(0, waitMin − 10) × 0.04`）；`CUST2_TAU = 0.30`；
  `cust.daySummary`（Tier A，每店每天 1 条）。
- `customer/customers.js:96` 出餐信号（`≤10 分钟 +6 / ≥16 分钟 −8 / 中间线性`）；
  `customers.js:115` `CUST_IMPACT` 矩阵（`slowCook` 上班族 −4 / 学生 −1 / 家庭 −1 / 游客 −2）；
  `customers.js:127` `CUST_IMPACT_SLOW_COOK_MIN = 16`；`customers.js:128` `CUST_IMPACT_QUEUE_RATE = 0.12`；
  `customers.js:131` `repFactor = clamp(0.72 + 加权口碑 × 0.0043, 0.78, 1.15)`；
  `customers.js:146` `CUST_MEMBER_PAD_K = 0.5`；`customers.js:407` `_custCookAvgMin`
  （配送订单时间线）；`customers.js:423` `_custLostRate`；`customers.js:591` `slowCook` / `queue` 日级触发。
- `delivery.js:348/382` `cookEst = 8 + min(10, 在制单数 × 2)`；`delivery.js:383` `kitchenPrepFactor`
  再乘（本批加 `o._emp3Cook` 跳过守卫）；`delivery.js:484/621/765` `_cookMin >= 15` 三处线。
- `kitchen/kitchen.js:377` `kitchenPrepFactor`（`1 − 0.28 × 预处理段销量占比 × …`，下限 0.72）；
  KITCHEN-DESIGN §4.3（只注入制作时长一处、不进 `expectedTraffic`、不进评分公式本身）。
- `dish/dishes.js:97` `DISH_PHASE2_TRAFFIC = false`；`dishes.js:823` `dishMenuFactor`；
  `dishes.js:810` `dishTakeFoodDeltaC`；`dishes.js:925` `dishDayTick`。
- `tests/unit/sim2-shadow.js` `createCustWorld`（阶段 2 夹具，本批扩 `createEmp3World`）；
  `bench-baseline.json` 68 店快进 1 天 127.3ms（2026-12-05，阶段 1 基线，共享 1.5 核 VM）。
