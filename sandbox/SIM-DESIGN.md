# 实时模拟引擎 SIM — 设计文档

> 位置：`sandbox/sim.js`（约 28KB，零依赖，只读一个适配层）· 演示：`sandbox/sim-demo.html` · 测试：`tests/unit/sim.test.js`、`tests/e2e/sim-demo.mjs`
> 状态：已建成并验证，**已于 2026-12-02 并入 twin.html**（集成实录见 §8.6，用户批准后执行；第二步迁入游戏本体尚未开始）。

## 1. 引擎是什么

SIM 把四个系统串成一台连续运转的机器：**时间推进 → 事件调度 → 门店客流与结算 → 员工更新 → 总部协同**。每 500ms 的一次 tick 只做一件事：把游戏时钟往前推 `0.5 × 速度` 分钟，其余一切（客流、日结算、员工状态、部门行动）都由时间边界与事件驱动，而不是各处零散调用。

设计约束（任务要求）：

- 不碰 twin.html、不改任何已有 sandbox 源码、不等数据统一。引擎通过 `SIM.data` 适配层读数据：有 `GAME`（中央数据仓）就读 `GAME`，没有就读现有全局量（`gDay`、`gMin`、`GAME_CASH`、`GAME_LOAN`、`BIZ`、`DEPTS`、`EMP`）。以后切到 `GAME` 只改适配层一行。
- 复用已有系统，不重做：员工行为走 `life.js`（引擎是它的调度器）、门店流程参考 `live3d.js` 的顾客状态机（只做数据层版本，不做 3D）、总部协同调用 `appr.js` 的 `newAppr`、`cross.js` 的 `XTASK`、`proj.js` 的项目、`life.js` 的 `feedAdd`。
- 绝不静默丢弃：适配层调不到目标函数时，记入 `SIM.log`（引擎日志，上限 100 条），调用方永远能看到动作去哪了。

## 2. 引擎循环

```
SIM.tick(dtMin)                      # dtMin 为游戏分钟；速度 0 或 paused 时直接返回
  └─ _advance(m)                     # 按 ≤60 分钟分块
       ├─ _flowAll(m)                # 全部 68 家门店跑客流（见 §4；内部再按 5 分钟切小步，见 §4.4）
       ├─ 写回时钟（全局量 / GAME）
       ├─ 小时边界 → _onHourBoundary → SIM.empTick(hour)
       └─ 日边界（min ≥ 1440 → day++）→ _onDayBoundary
            ├─ 结算昨日全部 68 家门店 → SIM.lastSettle {day, rev, profit, orders, perStore}
            ├─ lifeTick()（若存在；它内部守卫 LIFE.lastDay，防重复）否则 lifeDayTick()
            ├─ SIM.deptTick()        # 总部协同（见 §6）
            ├─ 发薪日（day % 30 === 1 时排 payday 事件）与 A/B 类计划的 3 天后巡店回访
            └─ 清理 30 天以上的去重标记 SIM.flags
       └─ SIM.runDue()              # 到点事件出队执行（见 §3）
```

- 速度语义与现有顶栏一致：`SIM.setSpeed(0/1/2/4)`；暂停时 tick 不推进；`1× = 1 真实秒推进 1 游戏分钟`（500ms  tick 推 `0.5 × speed` 分钟）。
- 日历：第 1 天 = 2025-01-01（与 cityreal 一致）；`SIM.dateOf(day)`、`SIM.weekdayOf(day)`（day 1 为周三）供各处共用。
- 快进：`SIM.tick(1440)` 一次推一整天，日边界、结算、发薪、部门协同全部正常触发（实测 14 小时快进 8 家店约 50ms）。

## 3. 事件调度器

`SIM.schedule({day, min, kind, payload, label})` → 按 `at = day×1440 + min` 排序的优先队列 `SIM.queue`（id 自增 `SIM.seq`）；`SIM.runDue()` 取出所有到点事件，逐个 `SIM.dispatch(e)`；处理函数抛错只记一条 `SIM.log('错误', …)`，不中断后续事件；未知 kind 记日志后跳过。

### 事件类型表

| kind | 触发方 | 行为 | 链式后续 |
|---|---|---|---|
| `settle` | 日边界 / 手动 | `SIM.settleDay(store, day)`，单店或全部结算（见 §5） | 无 |
| `payday` | 日边界（day%30===1）/ 预排 | 发薪：工资总额 = Σ 在职员工月薪；现金不足 → 动态警告 + 记日志，不扣款；充足 → 扣款并记日志 | 无 |
| `training-done` | 培训安排（3 天后） | 员工 `trainDue=0`、能力 +2、满意度 +3、状态回工作中，记一条记忆与动态 | 无 |
| `delivery` | 预排 / 采购到货 | 采购单 `已发货 → 已入库`；匹配库存行（肉类→含「肉/虾」的行等）库存 +300、可用天数 +3；播报动态 | 库存增加后若仍告急，下次 `deptTick` 会再发起采购 |
| `milestone` | `deptTick` 的项目规则 | 项目到期前 2 天未完成 → 播报 + 下发跟进任务 | 无 |
| `inspection` | `deptTick` 的质量规则 | 门店健康 −2（最低 40）、下发飞行检查整改任务（截止 +3 天）、播报 | 整改任务由玩家/督办中心推进 |
| `visit` | 日边界（A/B 类计划完成 3 天后） | 巡店回访：播报该店健康变化（处理前 → 现在） | 无 |

链式示例（已验证）：`delivery` 事件 → 采购单变已入库 → 库存 +300 → 动态播报；`training-done` 由「安排培训」按钮排入 3 天后。

## 4. 门店流量模型

### 4.1 日客流

```
预期日客 = 座位数 × 4.5（日均翻台）× 客流系数
客流系数 = (0.6 + 健康/100×0.6) × 周末 1.12 × 天气 × 季节 × 节假日
```

- 天气：按天确定性种子，晴 1.0（60%）/ 多云 0.92 / 雨 0.85 / 恶劣 0.72，当天内固定。
- 季节：按月份 0.95（冬）～1.08（7 月）。
- 节假日：国庆 10/1–7 ×1.3、春节 ×1.15、五一 ×1.2。
- 小时曲线 `HOUR_CURVE`（24 值，午市 11–13、晚市 17–20 双峰，归一化后作分布用）。

### 4.2 聚合流量（67 家非旗舰店）

每步（≤5 分钟，见 §4.4）按小时曲线产生到店 → 排队（上限 = 座位×0.5，超出的记流失）→ 入座（有空位即入座）→ 下单（平均 3 分钟）→ 进厨房（在制品上限 = 厨师数×2，厨师 = 员工×0.3）→ 出菜（平均 8 分钟）→ 上菜：70% 堂食上桌 / 30% 外卖进骑手池（骑手 = 员工×0.2，≥2 人）→ 堂食用餐 35 分钟 / 配送 20 分钟 → 结账（客单价 ¥33 计入今日营收）。

### 4.3 逐客明细（旗舰店：天河城店）

与 `live3d.js` 的顾客状态机同构，数据层实现：每位顾客是对象 `{id, state, t, delivery, ticket}`，状态 `queued → seated → ordered → cooking → ready → delivering/eating → paying → left`，各站耗时 3/8/1/20/35/1 分钟；容量关口（空位、厨师并行、骑手）关着时原地等待、不跳站；离店顾客只保留最近 20 条。`SIM.flagshipStages()` 返回各阶段人数 + 最近 12 位顾客，供演示页与以后 twin 的旗舰店面板用。

### 4.4 步长无关性（实测修掉的真 bug）

各环节的累积器数学假设步长远小于环节时长（点单 3 分钟、制作 8 分钟）。最初 `_advance` 按 60 分钟分块时，厨房每步最多只出 `capCook` 道菜——60 分钟大步长下吞吐只有 8 道/小时，午市需求 39 道/小时被活活卡住，快进一天只有 710 单且全店亏损。修复：`SIM.flowTick` 内部按 **5 分钟**切小步（`SIM._flowStep` 为单步逻辑），旗舰店的阶段计数改为增量维护（过站只改两个数字，不全量 filter，避免步数暴涨后变慢）。修复后：2 分钟步长 1281 单 vs 60 分钟步长 1265 单（仅差小时曲线边界近似），8 家店日结营收 ¥41,745、利润 +¥6,242、全部盈利；14 小时快进约 50ms。

### 4.5 不变量（测试覆盖）

- 队列、在制品、配送中、已结账等所有计数永不为负（转移量一律取 `min(来源, 上限)` 并钳制 ≥0）。
- 厨房在制品永 ≤ 厨师数×2。
- 结算营收恒 ≥0、利润为有限数、现金变动 = 利润之和。

## 5. 结算公式

`SIM.settleDay(store, day)`（按店+天去重，重复调用返回 null）：

```
当日客流 = 有实际客流 ? 今日已结账数 : 公式预期日客
营收 = 客流 × 客单价 ¥33
租金 = 面积 × ¥120/㎡/月 ÷ 30
人工 = 在岗人数 × ¥150/天
食材 = 营收 × 38%
利润 = 营收 − 租金 − 人工 − 食材
```

结果写入门店（`todayRev/todayProfit/todayCust/revTotal/profitTotal`）与资金（利润进现金，适配层 `addCash`）；日边界汇总进 `SIM.lastSettle`。实测（8 家演示店，第 214 天 10:30 起跑）：营收 ¥41,745、利润 +¥6,242、1265 单，8 家全部盈利。

常量表：`AVG_TICKET 33`、`RENT_PER_SQM 120`、`LABOR_PER_DAY 150`、`FOOD_COST_RATE 0.38`、`TURNS_PER_DAY 4.5`。

## 6. 总部协同规则表（`SIM.deptTick()`，每天日边界跑一次）

| 部门 | 触发信号 | 行动（函数存在时真调，不存在记 `SIM.log`） | 去重 |
|---|---|---|---|
| 运营 | 门店健康 <75 | 下发督办任务「门店经营诊断：X 店」（截止 +3 天）+ 动态播报 | 同店 7 天内一次 + 已有未完成同名任务不再建 |
| 供应链 | 某原料可用天数 <5 | 发起采购申请（`newAppr`，金额 = 日耗×15 天×单价，按品类定价：肉/虾 ¥30、菜/蛋 ¥8、油/面/米 ¥6、辣椒/花椒/鸡精 ¥20，最低 ¥1,000）+ 动态播报 | 同原料 7 天内一次 + 已有同名待审批不再建 |
| 财务 | 部门预算执行率 >85%（执行率 = 已用% + 预算占用/预算） | 下发任务「提交费用预测」（截止 +2 天）+ 动态播报 | 同部门 7 天内一次 |
| 人力 | 高潜力员工绩效 ≥88 且非总监，前 2 名 | 动态播报晋升考察提名 | 30 天内同一人一次 + 5 天内同名动态不再发 |
| 质量 | 门店健康 <70 | 安排次日 9:00 飞行检查事件（见 §3） | 同店 7 天内一次 |
| 项目 | 项目到期 ≤2 天且进度 <100% | 安排到期日 9:00 里程碑事件（见 §3） | 同项目 7 天内一次 |

实测（演示页）：青菜可用 1.5 天 → 采购申请 ¥31,200；品牌营销中心执行率 88% → 费用预测任务；陈晨/刘洋（高潜力、绩效 91/89）→ 晋升考察提名；天河城店健康 62 → 经营诊断任务 + 次日飞行检查。

**已知重复（集成时处理）**：`life.js` §5 也每 5 天发一次晋升考察提名，`life.js` §1 也有培训完成处理——集成时二选一，留引擎的事件版，退役 life.js 的散调用（见 §8）。

## 7. 员工行为更新

- 日边界：调 `lifeTick()`（若存在；它内部按 `LIFE.lastDay` 守卫，防重复）否则 `lifeDayTick()`——生活模拟、离职意愿、自主决策 A/B/C、关系演化全部由它跑，引擎只负责在正确的时间点调一次。
- 小时边界：`SIM.empTick(hour)` 按负荷漂移精力/压力/情绪（负荷 >100 耗精力涨压力，反之恢复），并切换员工状态：培训中（`trainDue > 当天`）/ 休假中（`leaveDays > 0`）/ 巡店中或处理问题（有进行中的自主行动计划且当前步骤含巡店）/ 加班中（19 点后且负荷 >115）/ 工作中。缺失字段的员工跳过漂移，不报错。

## 8. 并入 twin.html 的集成计划（已完成，2026-12-02）

### 8.1 拼接到哪

- `sim.js` 拼到 twin.html，位置：`life.js` 之后、`twin.html` 主逻辑之前（与其它 sandbox 模块同一拼接区；**按 `game-dev/AGENTS.md` 教训：只拼函数不够，sim.js 自带全部常量，无外部数据块依赖**，拼后在浏览器里实际调一次 `SIM.tick(60)` 验证）。
- 演示页的桩 `newAppr/feedAdd/XTASK` 不要拼——twin 里已有真的 `appr.js/cross.js/life.js`，适配层会自动接上。

### 8.2 替换时钟 tick 的哪几行（twin.html 第 724–735 行）

现状：

```js
setInterval(() => {
  if (speed > 0) { gMin += 0.5 * speed; if (gMin >= 1440) { gMin -= 1440; gDay++; } renderClock(); }
  const now = performance.now();
  if (window.CITYREAL && now - lastSync > 900) { lastSync = now; CITYREAL.syncClock(gDay, gMin / 60); }
  const curDay = gDay + gMin / 1440;
  if (lastPlanDay === null) lastPlanDay = curDay;
  const dDays = curDay - lastPlanDay;
  if (dDays > 0.001) { lastPlanDay = curDay; let ch = false; PLANS.forEach(p => { if (p.status === 'active' && advancePlan(p, dDays)) ch = true; }); if (ch) refreshPlansUI(); }
  if (typeof talentTick === 'function') talentTick();
  if (typeof lifeTick === 'function') lifeTick();
}, 500);
```

改为：

```js
setInterval(() => {
  SIM.tick(0.5 * SIM.speed);            // 推进时钟 + 客流 + 日/小时边界 + 事件 + 部门协同
  renderClock();
  const now = performance.now();
  if (window.CITYREAL && now - lastSync > 900) { lastSync = now; CITYREAL.syncClock(gDay, gMin / 60); }
  const curDay = gDay + gMin / 1440;    // 扩张计划推进保留：SIM 不动 PLANS
  if (lastPlanDay === null) lastPlanDay = curDay;
  const dDays = curDay - lastPlanDay;
  if (dDays > 0.001) { lastPlanDay = curDay; let ch = false; PLANS.forEach(p => { if (p.status === 'active' && advancePlan(p, dDays)) ch = true; }); if (ch) refreshPlansUI(); }
  if (typeof talentTick === 'function') talentTick();  // 月度流失仍走 talentTick；lifeTick 不再单独调（SIM 日边界已调）
}, 500);
```

要点：

- `SIM.tick` 内部写回 `gDay/gMin`（适配层），所以 `renderClock()` 与 `CITYREAL.syncClock` 读到的仍是同一套时钟；`speed` 变量与顶栏按钮共用——把顶栏的暂停/1×/2×/4×与「下一天」按钮接到 `SIM.setSpeed` / `SIM.tick(1440)` 上（`#btnStep` 目前是 `gDay++; gMin = 7*60`，改为 `SIM.tick(1440)` 后日边界结算会正常跑一次，而不是跳过一夜）。
- `lifeTick()` 从 tick 里删掉——SIM 日边界已调，留着会跑两次（`lifeTick` 自身有 `LIFE.lastDay` 守卫所以目前是无害重复，但语义上应只留一处）。
- `talentTick()` 保留：月度流失（`gDay % 30`）仍由它守卫；但注意 `talentTick` 内部在有 life.js 时会委托 `lifeAttrition()`——与 SIM 日边界调 `lifeTick()` 是同一条生活模拟链的不同入口，集成测试时要确认每月 1 日只结算一次（断言：快进 30 天后员工数变化 = 一次流失结算的量）。

### 8.3 怎么消费 GAME（数据统一同事的工作）

- 集成时 `GAME` 已拼入 twin.html 顶部（见 `sandbox/DATA-ARCHITECTURE.md`）：`SIM.data` 会自动优先读 `GAME`（`time/money/stores/depts/employees/inventory/pos` + `GAME.select.deptEff`）。**不需要改 sim.js**，只需在集成测试里确认：
  - `GAME.money.cash` 与顶栏 `#stCash` 在结算后一致；
  - `GAME.stores` 与 `BIZ.storesX` 为同一数组（扩张完成 `addMany` 单写后，SIM 结算写入的门店字段能被门店总览表读到）；
  - `GAME.employees` 为 188 人 EMP（`SIM.empTick` 与 `life.js` 读同一份）。
- 若 `GAME` 尚未就绪，SIM 回落读全局量也能跑——但集成目标是全量走 `GAME`，回落只作兜底。

### 8.4 退役什么

- 底栏随机数 ticker（twin.html 第 738 行起的 `bkRev/bkOrd/bkFlow` 2 秒随机递增）：改为读 `SIM.today`（真实客流累计）与 `SIM.lastSettle`（昨日真实结算），随机 ticker 删除。
- `life.js` §5 晋升考察提名、§1 培训完成处理：与 SIM 的 `_hrRule` 与 `training-done` 事件重复，集成时退役 life.js 的两处，留引擎版（事件可排期、可去重、可进日志）。
- `SIM.say` 播报仍走 `feedAdd` → 企业生态 feed，不新增播报通道。

### 8.5 集成验收清单

1. `SIM.tick(60)` 在 twin 里跑一次零报错；`SIM.day/gDay/LIFE.lastDay` 三者一致。
2. 顶栏现金在午夜结算后变化，且等于 `SIM.lastSettle.profit` 的累计。
3. 门店总览表今日营收列读到 `SIM.settleDay` 写回的 `todayRev`。
4. 快进 30 天：发薪事件触发 1 次（不是 30 次），月度流失结算 1 次。
5. 青菜类库存 <5 天时，次日审批中心出现一张真实采购申请（不再是演示桩）。
6. `test-all.sh` 全过（Vitest + 冒烟 14 项不掉）。

### 8.6 集成实录（2026-12-02，用户批准后执行）

**拼接**：`sim.js` 全文原样拼入 twin.html，位置 life.js 之后、营销活动之前（含全部常量，无外部数据块依赖）；拼后校验与 `sandbox/sim.js` 逐字一致。启动时 `SIM.bind()` + 从 7:00 补跑到当前时间（今日数字从真实客流累计起，约 217 单/¥7,161）+ `refreshBottom()`。

**与计划的出入**：
1. **适配层对齐**：GAME 实际是 `GAME.state` 形状（store.js），不是 §10 假设的扁平形状。`SIM.data` 增加 `_gs()` 分支优先读 `GAME.state`（time/money/stores.list/depts.list/employees.list/inventory.items/orders + `GAME.sel.deptEff`），扁平形状保留为第二顺位，全局量为兜底；写操作仍走全局量代理（gDay/gMin/GAME_CASH），代理写回 state 并发事件。`emps()/inv()/pos()` 在未播种时返回 `[]` 而非 null。
2. **结算写回**：`settleDay` 除 todayRev/todayProfit 外，同步写 `store.revenue/profit`——门店总览「今日营收」列、单店详情、经营排名、`GAME.sel.storeRevenueTotal` 都读这两个字段，改一处全表变真实。
3. **`_hrRule` 空守卫**：`(!emps || !emps.length)` 防御（未播种的 EMP 是 null 不是 []）。
4. **#btnStep**：暂停时 `SIM.tick` 会直接返回（speed 0），按钮改为临时把 `SIM.speed` 提至 1、跑完再恢复；`setSpeed` 同步写 `SIM.speed`，时钟 tick 每 500ms 再同步一次。
5. **底栏单位**：订单/客流由「万单/万人」改为「单/人」——引擎是 8 家明细店的真实计数（217 单），用万单位会显示 0.0；小字改为「昨日结算 ¥X · 利润 ¥Y」/「实时累计 · 广州 8 家门店」。

**life.js 退役（sandbox/life.js 与 twin.html 同步改）**：§1 培训完成、§5 晋升考察两处删除，留引擎版；培训按钮改为排 `training-done` 事件（3 天后 9:00）；§6/§7 顺延为 §5/§6。

**§8.5 验收结果（tests/e2e/sim-twin.mjs，26 项全过）**：
1. `SIM.tick(60)` 零报错，SIM.day = gDay；注：不过午夜的 tick 不触发 lifeTick，LIFE.lastDay 仍为初始 null 属正常，越过午夜后 LIFE.lastDay = gDay 已验证。
2. 午夜结算后现金变化精确等于 `lastSettle.profit`：第 214 天 ¥265,700 → ¥275,665，利润 ¥9,965；`lastSettle` 营收 ¥62,337、1,889 单。
3. 门店 revenue 已写回结算值（= todayRev，¥5,280）。
4. 快进 30 天：发薪事件 1 次（`SIM.log` '发薪' 1 条，`LIFE.lastPayDay` = 241）；月度流失结算 1 次（`_attrDoneDay` = 240，员工 188 → 186）。
5. 青菜库存 1.5 天 → 次日出现真实采购申请（¥31,200；同日另有鸡蛋/食用油/面粉/大米/鸡精/冻品虾仁 6 张同类申请，均 <5 天）。
6. `./test-all.sh` 全过（Vitest 63/63 + 冒烟 14/14，零 pageerror、零 console error）。

**两个实测发现**：
- **人力规则在真实数据上从不触发**：门槛 perf ≥ 88，高于花名册最高分 87（林静姝）；潜力「高」仅 2 人。规则接线本身已验证（测试立达标者马丽 perf 90 后正常提名，去重标记 hr: 存在），但门槛是否下调（如 ≥85 则马丽/林静姝达标）需产品侧定夺，**本次未改门槛**。
- **现金增长核对**：第 214 天利润 ¥9,965 偏低（开场只补跑 7:00 起的客流 + 当天天气系数低），之后稳定每天 ¥2.1–3.0 万；34 天现金 ¥265,700 → ¥1,055,099。逐日对账 10 天，每一天现金变化都精确等于当日结算利润，#stCash 与 GAME_CASH 一致，**无重复记账**。

**测试侧教训**：`LIFE.feed` 上限 40 条，30 天快进后早期动态会被顶出，断言发薪/提名不能数 feed，要数 `SIM.log` / `SIM.flags` / `LIFE.lastPayDay`。

## 9. 测试结果（2026-12-02）

- 单元：`tests/unit/sim.test.js` 13 项，Vitest + fast-check，全过。覆盖：事件准时触发、事件链式、结算营收恒 ≥0 且现金变动 = 利润（60 组随机门店参数）、队列与在制品永不为负且厨房 ≤ 厨师×2（60 组随机参数）、厨房吞吐上限、总部协同阈值触发与去重（运营/供应链/财务）、推进一整天后 SIM/全局天/生活模拟同一天、暂停语义、旗舰店逐客阶段计数一致、到货事件（采购单已入库 + 库存 +300）、培训完成事件（能力 +2）。
- 全量：`./test-all.sh` 全过——Vitest 63/63（含 sim 13 项、sim-perf 7 项与 store 15 项）+ Playwright 冒烟 14/14。
- 性能回归：`tests/unit/sim-perf.test.js` 7 项（§11），`node bench-sim.mjs` 基线见 `bench-baseline.json`、优化后见 `bench-optimized.json`。
- 演示页：`tests/e2e/sim-demo.mjs` 14/14 通过（8898 自动起 rangeserver；数字随时间变化、快进 1 天结算、到货/发薪事件、门店下滑→诊断任务、安排培训入队、零 pageerror、零 console error）。截图：`ui-framework/desktop-shots/71-sim-demo.png`。
- 集成验收：`tests/e2e/sim-twin.mjs` 26/26 通过（GAME 接线、时钟推进、底栏、§8.5 六项、培训事件、晋升退役、零 pageerror、零 console error）。截图：`ui-framework/desktop-shots/73-sim-twin-map.png`（地图主界面）、`74-sim-twin-sheet.png`（门店总览结算后营收）。
- 测试中修掉的两个真问题：① `SIM.data.addTask` 只在 `seedCross` 存在时才写 `XTASK`，独立演示页里任务被记日志丢弃——改为只要 `XTASK` 存在就写入；② 60 分钟大步长卡住厨房吞吐（§4.4），改为 5 分钟步进 + 旗舰店增量计数。

## 11. 性能（2026-12-02 优化）

测量方法：`node bench-sim.mjs`，vm 沙箱 + 合成世界（门店按固定公式生成，188 员工，13 部门），`performance.now()` 计时；快进 1 天 = `SIM.tick(1440)`；共享 1.5 核 VM，绝对值随负载波动，优化前后同机同脚本对比。基线见 `bench-baseline.json`，优化后见 `bench-optimized.json`。

### 11.1 基线 vs 优化后（毫秒）

| 门店数 | 快进 1 天：基线 | 快进 1 天：优化后 | 快进 7 天均摊/天：优化后 |
|---|---|---|---|
| 8 | 70 | 43–99（首测含 JIT 预热） | ~19 |
| 68 | 184.25 | 92–105（典型 ~95） | ~81–93 |
| 200 | 559.51 | 231–269 | ~218–256 |
| 500 | 1194.1 | 544–630 | ~541–617 |

分项（68 家店）：60 分钟 flow 7.198 → 3.7–3.9ms；全部门店结算 0.414 → 0.25ms；deptTick 0.904 → 0.044ms；empTick(12) 0.685 → 0.40ms；队列插入 200 个事件 0.629 → 0.11ms；队列出队 200 个事件 2.964 → 2.1–2.9ms（基本持平，出队成本在 dispatch 不在队列结构）。单 tick（68 店）：1 分钟步 0.856 → 0.23ms；5 分钟步 0.863 → 0.43–0.52ms；60 分钟步 7.425 → 3.7–4.2ms。

### 11.2 瓶颈分析

flow 占快进耗时的约 90% 以上（68 店：288 次 5 分钟切片 × 68 店 ≈ 2 万次门店步进，单步约 3.5µs）。优化前的热点是：每店每步 2 次 `Date()` 分配（seasonFactor/holidayFactor 经 `SIM.dateOf`）、`HOUR_CURVE.reduce(24)` 每店每步、旗舰店每步重建计数（8 次 filter）。修掉后剩余成本就是流水线本身的算术（6 个累加器 + 6 次 `Math.floor` + 约 40 次属性读写）；本地别名、隐藏类预热等微优化实测无收益（别名版 89ms vs 现状 78ms）。

### 11.3 各优化点的取舍

1. **事件队列改二叉堆**：插入/取出 O(log n)。`SIM.queue` 仍是数组（堆本身），`length`/`some` 等用法不变；要按时间读前 n 条用新增的 `SIM.peekQueue(n)`（演示页已改）。代价：堆内顺序不再是时间序，直接读 `queue[0..k]` 当作时间序的代码都要改走 `peekQueue`。
2. **旗舰店顾客对象池**：离店顾客对象回收复用，实测一天 164 次到店，新建 33、复用 131；池上限 500；离店保留最近 20 条用于展示，压缩时单遍完成。代价：对象复用后 `id` 会重赋，不要在顾客对象上挂长期外部引用。
3. **固定时间步累加器**：`_advance` 里时钟照常推进，`_flowAcc` 累积满 5 分钟跑一次 `_flowAll(5)`，午夜前补完余量、午夜处分段。行为变化：60 分钟步的客流曲线现在按切片时刻的小时取（旧版整段按结束小时取），日营收差约 1.6%（实测 1.64%，在 <2% 预算内，见 sim-perf.test.js）。5 分钟切片是厨房吞吐上限的语义（§4.4），不能再放大。
4. **确定性随机数**：`SIM.setSeed(seed)`，默认 0 与旧版完全一致（天气种子 `day*13+5`、旗舰店种子 `store.id*7919+day` 在 seed 0 下原样复现；`setSeed(0)` 与不调用跑出完全相同的一天，已测试）。主种子混入天气与旗舰店 rng；`setSeed` 时清天气/日因子缓存与各 flow 的期望客流缓存。
5. **整数分结算**：`revC/rentC/laborC/foodC/profitC` 全是整数分；对外元字段仍为整数元，与旧版完全一致（food 按元取整，profit 由取整后分量相减）。新增字段只做加法。
6. **日志复用 + DOM 节流**：`SIM.log` 超 100 条时丢掉的条目对象回收进池；演示页 tick 每 100ms、DOM 最多 250ms 一刷（1× 速率不变：1 游戏分钟/真实秒），顶栏加 `#cPerf` 读数（tick 滑动平均 ms、事件数、在店顾客数，快进时显示快进 1 天耗时）。
7. **deptTick 脏标记**：`_sig` 存各规则上次信号值（门店健康/原料可用天数/预算执行率取整/员工绩效），信号不变且去重期内跳过昂贵的子扫描；触发条件与去重语义不变。实测 68 店 deptTick 0.904 → 0.044ms。
8. **其余微优化**：`_curveNorm/_curvePerMin` 预计算一次；`_dayFactor(day)` 按天缓存（周末×天气×季节×节假日）；`expectedTraffic` 按店+天+健康缓存；抖动按店+天缓存；每店配置（厨师/骑手/厨房上限/排队上限）缓存；`flagshipStages()` 读增量维护的计数字段，不再 8 次 filter；`flowState` 字面量一次建好全部字段（动态加属性一说实测无收益，属防御性写法）。

### 11.4 性能预算与回归测试

`tests/unit/sim-perf.test.js` 7 项：步长无关性（1 分钟 vs 60 分钟，日营收/订单差 <2%，实测 1.64%）、确定性（同一种子两次运行日志与结算完全相同；seed 0 = 默认；不同种子确实改变天气与营收）、堆正确性（乱序入队按时间触发，同时间按入队顺序）、对象池复用、结算整数分（fast-check 60 组）、性能预算（68 店快进 1 天 <100ms、200 店 <300ms）。预算测试用精简世界（只加载 sim.js，与 bench 同构），预热一天后测 3 天取中位数；vitest 配置 `fileParallelism: false`——本机共享 1.5 核，并行 8 worker 时墙钟会被邻进程抢占膨胀 2–3 倍（实测 68 店中位数 72ms → 196–237ms），串行后 68 店 72–74ms、200 店 209–219ms，三次运行均稳定通过；套件总时长 3.5s → 5.2s。

### 11.5 已知瓶颈（优化不掉的）

- flow 占快进耗时约 90%，单步 3.5µs 已是该环境下流水线算术的实际成本；再往下要么放大固定步长（会改厨房吞吐语义，§4.4 的 bug 会回来），要么把流水线重写为批量向量化（改行为，超出本次任务）。
- 68 店快进 1 天在真实世界（含 188 员工生活模拟 + 13 部门）里约 95ms（bench 世界），在精简世界约 72ms；预算 100ms 的余量不大，共享 VM 负载高时单次测量会超——回归测试用预热后 3 次中位数 + 串行跑来压抖动。若以后门店数常态超过 200 家，快进 1 天将超过 300ms，需要按需再优化（首选：跳过零客流时段的门店步进，或把聚合流量从逐店步进改为按商圈批量算）。
- 8 家店的单日快进测量受 JIT 预热支配（43–99ms 波动），小规模数字以 7 天平均（~19ms/天）为准。
- deptTick 的 `_projRule` 仍调 `projAll()`（项目列表构建），量不大，未做增量；empTick（小时边界员工漂移，约 0.4ms/次、一天约 5ms）未动。

## 10. 已知限制

- `SIM.data` 读 `GAME` 的形状约定为 `{ time:{day,min}, money:{cash,loan}, stores:[], depts:[], employees:[], inventory:[], pos:[] }` + `GAME.select.deptEff`；若 `GAME` 实际字段名不同，集成时对齐适配层即可，引擎本体不动。
- 旗舰店判定：门店名含「天河城」否则取第一家门店；多城市时以后按玩家当前城市选旗舰店。
- 结算只覆盖「今日已结账」的已实现营收；在途顾客（用餐中/配送中）计入次日，不提前确认收入。
- 天气/季节/节假日系数是引擎自带的日历公式，与 cityreal 的视觉天气同源（第 1 天 = 2025-01-01），但两套系数目前各自维护，集成后应以 cityreal 的天气为准、引擎只读结果。
