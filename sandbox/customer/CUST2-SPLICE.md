# SIM V2 阶段 2 · 顾客 Agent 拼接文档（CUST2-SPLICE.md）

## 拼接顺序（build-twin.mjs 清单内，相对 sandbox/）

```
store.js → ledger.js → customer/customers.js → competition/rivals.js
  → dish/dishes.js → customer/cust2.js → sim.js → delivery.js
  → customer/cust2-ui.js（界面组，见其 CUST2-UI-SPLICE.md）
```

- `cust2.js` 必须在 `sim.js` 之前：`sim.js` 的 `_custTick` / `_flowStep` / `_onDayBoundary`
  在运行时调用 `cust2.js` 的全局函数（`cust2DemandSlice` / `cust2DayClose` /
  `_cust2TakePending` / `_cust2Note*` / `_cust2ReviewStarsFor`），均经 `typeof` 守卫，
  但 `CUST2_READY` 就绪判断要求 `cust2.js` 已执行。
- `cust2.js` 必须在 `customers.js` / `rivals.js` / `dishes.js` 之后：它在运行时
  读 `custMixOf` / `custRepOf` / `rivalGetPriceFactor` / `rivalState` / `dishMenuFactor` /
  `dishState` / `delivDemandFactor`（均经 `typeof` + 就绪旗守卫）。
- `cust2.js` 必须在 `delivery.js` 之前或之后均可：它只读 `delivDemandFactor`，
  不调 `delivSignFromFlow`（外卖签收在 `sim.js` 的 `_custTick` 里调）。
- 拼接时必须连同 `cust2.js` 顶部 `CUST2_*` 常量区一起拼（常量是函数的一部分，
  漏拼即 ReferenceError；见 game-dev/AGENTS.md 拼接教训）。

## 本批改动的文件

| 文件 | 改动 |
|---|---|
| `customer/cust2.js`（新建） | 顾客 Agent 唯一新业务模块：常量区、商圈分组、需求生成、选店效用、日统计、评价、日汇总、`CUST2` 对外对象、`cust2Ensure()` |
| `customer/CUST2-SPLICE.md`（新建，本文件） | 拼接顺序 |
| `sim.js` | `SIM._evB`（Tier B 专写通道）；`SIM._ev` 的 Tier B 侧改走 `EVLOG.recordTierB` 单份缓冲；`SIM.reset` 内 `SIM._tierB` 即 `SIM2.tierB` 同一数组；`SIM.setSeed` 清顾客切片缓存；`SIM._custNew` 池对象字段一次建齐；`_flowAll` 切片需求 + 大步长拆 5 分钟；`_flowStep` 加 CUST2 就绪守卫；`_flagshipTick` 改名推广为 `SIM._custTick`（8 店共用，旧名保留别名）；`_onDayBoundary` 末尾调 `cust2DayClose(day-1)` |
| `ledger.js` | `EVLOG.recordTierB` 过期清理由逐条 `shift()` 改为一次 `splice`（同语义，O(n²)→O(n)；阶段 2 逐客事件每天上万条进缓冲，日界清理原写法在 8 店世界一次要数百毫秒） |
| `store.js` | `GAME.state.sim2` 字面量注释补 cust 子域说明；`GAME.sel` 加 4 个只读薄代理 `cust2Today/cust2SegMix/cust2Queue/cust2LostToday`（cust2.js 未加载时回退 0/空值） |
| `customer/customers.js` | `_custDayStep` 的流失率信号优先读 `dayStats[endedDay]`（无则回退 `_custLostRate`）；queue 冲击扫描前查 pending 去重（与 `_onDayBoundary` 开头的流失交接同一信号只发一条） |

## 不动的文件（本批只读）

`competition/rivals.js`、`dish/dishes.js`、`delivery.js` 一行不改；
`DISH_PHASE2_TRAFFIC` 保持 `false`；`twin.html` 不碰（集成组专人）；
封存手游仓库不动；`cityreal.js` 与地图文件不动（地图组并行）。

## 口径裁决（2026-12-10，父 orchestrator 定案）

- `cust.pay` **包含外卖单**；`store.pay` / `_payAgg` 汇总堂食 `_emitPay` + 外卖签收金额；
  验收按 P == S（P = cust.pay 数，S = store.pay 数），A3 字面
  Σcust.pay == Σstore.pay == revC 成立。
- 外卖现金仍只走 `delivSignFromFlow` 单点入账（`_delivSettle` 内 earn），不另调 `_emitPay`；
  切片末一次 `_emitPay(store, payN + delivN, payC + delivC)` 只改汇总口径，不改入账点。
- 选店纯函数可测入口：`CUST2.chooseProb` / `CUST2.chooseProbs` / `cust2ChooseProb`
 （另有 `CUST2.utility` / `cust2Utility`；候选名见 `tests/unit/cust2-spec-ref.js`）。

## 日统计字段（界面组三项，规格 §5.1/§2.1 范围内）

- `ds.lunch` / `ds.dinner`：午市（11:00–13:00）/ 晚市（17:00–20:00）到店数；
  同值镜像在 `ds.arrivedBySlot.lunch` / `ds.arrivedBySlot.dinner`。
- `ds.lunchLost`：午市时段内流失数（queue_full + wait_timeout）；同值镜像在
  `ds.lostBySlot.lunch`。字段未落地前界面恒不发午市动态，不拿全天流失冒充。
- `ds.rivalBySeg`：一次需求只记一次，归属锚点店（对手店的 `anchorStoreId` 在该商圈内
  的本店，否则商圈内距对手最近的本店）；界面取各店 `rivalBySeg` 之和即商圈对手合计。

## 验收

- `tests/unit/sim2-stage2.test.js`（A1–E4）、`tests/unit/cust2-invariants.test.js`
  （含 `cust2-spec-ref.js` 参考实现对照与源码自查：禁 `Math.random` / `Date.now`、
  非注释行禁旧客流公式名、含 `SIM._ev(` 的非注释行至多 1 行且须含 `daySummary`——
  本实现为 0 行，`cust.daySummary` 直接写 `EVLOG.record`）。
- 相关回归：`sim2-stage1`、`sim2-ledger`、`sim2-shadow`、`customer-invariants`、
  `competition-invariants`、`dish-invariants`、`sim-perf`、`sim.test.js`、
  `save.test.js`、`delivery.test.js`。

## 已知遗留（测试夹具缺口，见汇报）

- `tests/unit/sim2-shadow.js` 的 `createCustWorld` 只有 1 家详细店（天河城店，id 1，
  无 zone），且无 `行无疆·广州1店` 锚点：B2（满队对照需邻店分流）/ B3 / E3
  （按名找锚点会抛错）无法通过，需测试组把夹具扩成 8 家真店；实现侧不改测试文件。
