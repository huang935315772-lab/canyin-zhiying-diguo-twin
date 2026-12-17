# 数据架构 · 餐饮直营帝国桌面原型（twin.html）

> 中央数据仓：`sandbox/store.js`（`GAME`），已拼入 `ui-framework/prototype/twin.html` 主脚本顶部。
> 目标：一个域只存一份，派生指标只在一个地方算，写操作只走一种方法。
> 不改 UI 文案、不改玩法数值——只统一数据来源。

## 1. 总览图

```
                          ┌──────────────────────────────┐
                          │  GAME.state（唯一数据源）      │
                          │  store.js · GAME               │
                          └──────────────┬───────────────┘
        ┌────────┬───────┴───────┬────────┴───────┬────────┬─────────┐
        ▼        ▼               ▼                ▼        ▼         ▼
     time    money           stores         employees   depts   inventory
   day/min   cash/loan   total/gz/list   list/flows   list   items/orders
   speed                                     (EMP)    (DEPTS)  /cand
        │        │               │                │        │         │
        └────────┴───────┬───────┴────────────────┴────────┴─────────┘
                         ▼
              GAME.sel（派生指标，单一定：义，每次现算）
     storeCount / gzStoreCount / totalStaff / laborCost / deptEff /
     collab / attrition / heldTotal / pendingApprCount / lowStock …
                         │
                         ▼
              GAME.mut（写操作，校验 + 版本 + 事件）
     money.spend/earn/borrow/repay · time.advanceDays ·
     stores.add/addMany/setHealth · employees.hire/leave/raise/transfer ·
     depts.expand/shrink · inventory.addOrder/addCandidate
                         │
                         ▼
              GAME.on / emit（事件总线）
     money / stores / time / employees / depts / inventory / orders /
     approvals / projects / cross / eco
     → 顶栏计数器 updateTopCounters 已订阅 money/stores，不再手动调用
```

派生关系（谁由谁算出，只在 `GAME.sel` 里算）：

```
门店数            = stores.total（全公司 68）／ stores.gz（广州 8）
详细档案数        = stores.list.length（8 家样本 + 新开店）
总部人数          = employees.list.length（188）
部门在岗          = employees.list 按 dept 计数（deptStaffed）
月人力成本        = employees.list 薪资之和（deptLaborCost 求和）
部门效率          = deptEffLive(d)（能力/编制/负荷/流失/满意度/精力）
部门流失率        = deptAttrition(d)
协作分            = collabScore(a, b)（共同项目 +2）
预算占用          = approvals.held 各部门之和
待审批数          = approvals.list 里 status = '待审批' 的个数
低库存            = inventory.items 里可用天数 < 2 的项
```

注意 68 与 8 的区别（原型固有设定，不改数值）：`stores.total = 68` 是全公司门店数，
`stores.list` 是 8 家详细档案（广州样本 + 新开店），`stores.gz = 8` 是广州门店数。
三者由 `GAME.mut.stores.addMany` 统一维护，新增 n 家店时同步 +n。

## 2. 清单：旧全局量 → GAME（已完成）

| 域 | 旧来源（已退役为代理） | 现在的唯一来源 |
|---|---|---|
| 时间 | twin.html `let gDay/gMin/speed` | `GAME.state.time`；`gDay/gMin/speed` 为代理；`GAME.mut.time.advanceDays/advanceMinutes` |
| 资金 | expand.js `GAME_CASH/GAME_LOAN` | `GAME.state.money`；代理同名；写走 `GAME.mut.money.spend/earn/borrow/repay` |
| 门店计数 | expand.js `GAME_STORES/GAME_GZ_STORES` | `GAME.state.stores.total/gz`；代理同名 |
| 门店表 | data.js `MOCK.stores` 与 `BIZ.storesX` 两份 | `GAME.state.stores.list`；两者均为其 getter（同一数组引用）；扩张完成只写一次（`addMany`） |
| 员工 | talent.js `EMP/XFLOWS` | `GAME.state.employees.list/flows`；代理同名 |
| 部门 | hq.js `DEPTS`（const，静态 `eff` 字段为播种前回退值） | `GAME.state.depts.list`（指向同一数组）；效率一律走 `GAME.sel.deptEff` → `deptEffLive` |
| 库存/订单/候选 | `BIZ.inv/pos/cand` | `GAME.state.inventory.items/orders/candidates`；`BIZ` 对应字段为其代理 |
| 审批 | appr.js `APPR/BUDGET_HELD` | `GAME.state.approvals.list/held`；代理同名 |
| 项目 | proj.js `XPROJ2` | `GAME.state.projects.list`；代理同名 |
| 跨部门登记表 | cross.js `XPROJ/XMEET/XREG/XARCH/XTASK/XWARN` | `GAME.state.cross.*`；代理同名 |
| 生态 | life.js `LIFE` | `GAME.state.eco`；代理同名 |
| 计划 | expand.js `PLANS`（const 数组，从不重赋值） | `GAME.state.plans`（指向同一数组） |

已迁移的写操作（走 `GAME.mut`，其余写操作仍走代理，数据仍在同一来源）：

| 写操作 | 旧写法 | 新写法 |
|---|---|---|
| 预算审核扣款 | `GAME_CASH -= p.cost` | `GAME.mut.money.spend(p.cost, …)`（不足则拒绝扣款） |
| 扩张完成并入 | `MOCK.stores.push` + `BIZ.storesX.push` 双写 | `GAME.mut.stores.addMany(newStores)` 单写 |
| 经营贷款 | `GAME_LOAN += b; GAME_CASH += b` | `GAME.mut.money.borrow(b)`（按万取整） |
| 加班赶工 | `GAME_CASH -= 8000` | `GAME.mut.money.spend(8000, '加班费')` |
| 审批执行付款 | `GAME_CASH -= a.amount` | `GAME.mut.money.spend(a.amount, …)`（不足则拒绝执行） |
| 项目小额费用记账 | `GAME_CASH -= amt` | `GAME.mut.money.spend(amt, …)` |
| 顶栏计数器刷新 | 各处手动 `updateTopCounters()` | 订阅 `GAME.on('money'/'stores', updateTopCounters)` |

退役：`BIZ.emps`（旧 12 人花名册）。twin.html 内无任何引用，已从 `BIZ` 字面量删除；
员工唯一来源是 talent.js 的 `EMP`（188 人全量档案）。`sandbox/suite.js` 里的同名旧花名册
随其旧版 `secHR` 一起留在归档快照里，不再拼入 twin.html（见第 4 节）。

## 3. 规则（新模块必读）

1. **只读 GAME，不自己存副本。** 需要门店/员工/部门/资金/时间，先看 `GAME.sel` 有没有现成
   selector；没有就加一个，不要在模块里另建数组或另算一份。
2. **派生指标不自己重算。** 门店数、总部人数、月人力成本、部门效率、协作分、流失率、
   预算占用、待审批数——只调 `GAME.sel.*`。不要在渲染函数里手写 `reduce` 再算一遍。
3. **写操作只走 `GAME.mut`。** 现金、贷款、门店、员工、部门编制、订单的新增/修改，
   一律调 `GAME.mut.*`。`spend` 失败返回 `false`（现金不足时不扣款、不变负），调用方据此提示。
4. **不要直接 `GAME.state.x = …` 覆盖整块状态。** 必须替换整个数组/对象时，走对应的代理
   setter（如 `EMP = […]`、`BIZ.storesX = […]`），它会递增版本并发事件；直接改 `state` 字段
   不会通知订阅者。
5. **UI 订阅事件，不要手动调刷新。** 需要响应数据变化的 UI，用 `GAME.on(事件, 回调)` 订阅；
   不要在业务函数末尾顺手调 `updateTopCounters()` / `refreshPlansUI()` 之外的刷新函数。
6. **新加全局量先问一句：能不能放进 GAME.state？** 能就放进去并配代理；不能（如纯 UI 状态
   `curDept/curTab`）也行，但要在本文件第 4 节登记。
7. **拼 twin.html 时 store.js 永远在最前。** `sandbox/store.js` 是源文件，twin.html 顶部是拼入
   的副本；改一处必须同步另一处。拼接方法见 `sandbox/TESTING.md` 与 `game-dev/AGENTS.md`。

为什么 selector 不缓存：旧模块会原地改对象字段（薪资、负荷、编制、满意度等），跨调用缓存
会过期。`GAME.sel` 每次现算——188 人 / 13 部门 / 十几家店的量级下足够快。等写操作全部
收敛到 `GAME.mut` 后，再给 selector 加版本缓存（`GAME.version()` 已提供变更信号）。

### 新模块登记：城市数据（2026-12-03，城市总览面板）

- **模块**：`sandbox/citystats.js`（CITY_REAL 真实广州数据 + 派生指标，一次算清），
  渲染在 `sandbox/citypanel-render.js`（面板刷新/更多 sheet/经营分析页签），样式
  `sandbox/citypanel.css`，面板 HTML `sandbox/citypanel-html.html`；三者拼入 twin.html，
  拼接脚本 `sandbox/splice-city-panel.py`（断言计数，一次写盘）。
- **派生指标进 `GAME.sel` 的是薄代理**：`sel.city*`（cityFacts/cityMarketDay/
  cityMarketDaySoFar/cityStoreCount/cityOurShare/cityDistrictStats/cityFlowCurve/
  cityWeather/cityRivals/cityCategoryHeat/cityPrices/cityEventsToday/cityDelivery/
  cityShareTrend/cityPanelValues），每项 1 行 `typeof` 守卫委托，citystats 未加载时回退 0/空值。
- **配送计数是 SIM 的实测仪表，不是估算**：`SIM.today.deliv` 与 `flowState.todayDeliv`
  由 `_flowStep` 配送结账分支与旗舰店逐客结账分支累计；2026-12-03 顺带修了一个 SIM
  bug——`Math.floor(m * 0.3)` 在每步只有 1–3 单时恒为 0，聚合门店永远 0 外卖，
  改为小数进位累加（`accDelivFrac`），实测外卖占比回到约 30%。
- **份额历史不进 `GAME.state`**：`twin_save_v1` 的恢复逻辑不会还原新顶层域，故份额
  历史走独立 sidecar 键 `twin_city_hist_v1`（localStorage，最多 30 条 {day, ourRev, city}，
  无 localStorage 时内存兜底），由 `refreshCityPanel` 在午夜结算后滚动记录；从安装日起算，
  未满 7 天时图表区显示「收集中」空态。
- **数据口径**（写在 citystats.js 的 CITY_REAL 注释里，面板与更多 sheet 有简写）：
  人口/GDP/人均 GDP/社消/餐饮营业额为 2024 年广州市统计局统计公报；门店数 18.6 万家
  出自《2024年广州国际美食餐饮产业大数据报告》（2024 年上半年在营门店数，
  时代周报/格隆汇 2025-04-13 报道），非政府统计口径；登记主体 24.8 万家为
  广州市商务局口径（截至 2024 年底餐饮商事登记市场主体），登记主体≠门店。
- **已知缺口（不编数）**：全市平均口碑分无数据源（只展示我方评分与好评率，不展示对比）；
  蔬菜/海鲜无单独价格行情（只列价格行情图已有的五花肉/鸡蛋/大豆油/高筋面粉四项）；
  无展会/演唱会结构化日历（城市事件只列节假日 + 当日游戏事件）；门店按坐标落点时
  全公司 68 家中只有 2 家在广州城区内（另 6 家在上海/北京/深圳/杭州），与 GAME.stores.gz=8
  的口径不一致，面板已在更多 sheet 里写明，待用户定。

## 4. 已知剩余重复（未迁移，待办）

- **审批执行里的部门/员工副作用仍直接写对象**：`execAppr` 的扩编/缩编（`d.hc += n`）、
  调薪（`em.salary += …`）直接改 `DEPTS`/`EMP` 对象字段，未走 `GAME.mut.depts.expand` /
  `GAME.mut.employees.raise`。数据仍在同一来源（同一对象），但不经过校验与事件。
  下一步：把这两处改成调 `GAME.mut`（注意 `logFlow` 的调用位置别丢）。
- **候选人流转仍直接改数组**：talent.js 招聘看板（`BIZ.cand['投递'].unshift`、
  `['面试']→['录用']` 的 `push/splice`）与 appr.js 招聘执行（`BIZ.cand['投递'].unshift`）
  直接操作 `GAME.state.inventory.candidates` 里的数组。数据在同一来源，但未走
  `GAME.mut.inventory.addCandidate`。
- **生活模拟的每日字段演化仍直接写员工对象**：life.js `lifeDayTick` 每天改
  `e.energy/e.stress/e.mood/e.satisfaction` 等字段（合理：高频逐人演化，走方法调用
  反而啰嗦；selector 现算所以不会读到旧值）。
- **部门 `cap`（编制上限）仍由 `seedTalent` 在 `DEPTS` 对象上现算**：`d.cap = hc + max(2, 15%)`，
  是 `DEPTS` 对象自身的派生字段，未进 `GAME.sel`。如需统一，可改成 `GAME.sel.deptCap(d)`。
- **静态展示数字未进 GAME**：总部总览的「办公评分 86 分 / 效率加成 +14%」、
  `DEPTS` 里的静态 `eff`（仅作 `EMP` 未播种时的回退值）、各部门 `kpis/mods/proj` 里的
  静态文案数字，仍是写死在 `DEPTS` 字面量里，与实时系统无关。改动需先确认数值口径。
- **归档快照文件**：`sandbox/suite.js`（旧版 pro-suite，含旧 `secHR/secHQ` 与 `BIZ.emps`）
  与 `sandbox/hq.js` 里的旧版 `secHQ`（卡片式总览）/`deptWorkbench`（旧单页版）未拼入
  twin.html——twin.html 用的是专业版重构后的版本。这些文件是历史快照，不要再从它们拼接；
  如需清理，整文件归档到 `sandbox/archive/`，不要只删一半。

## 5. 测试

- 新增 `sandbox/tests/unit/store.test.js`（15 项，Vitest + fast-check）：
  初始值一致、代理双向读写、spend 永不为负（属性测试 100 组随机现金/金额）、
  门店单表与同步增长、库存订单单源、员工总数 = 各部门在岗之和、部门效率 selector =
  `deptEffLive`、时间推进后各模块读同一天、事件订阅收到资金/门店变动（含直接写代理）、
  贷款借还、员工 hire/leave、部门扩编/缩编、版本号递增。
- `sandbox/tests/unit/expand.test.js` 有 1 处断言随统一更新：扩张完成后的
  `window.MOCK.stores.length` 由 1 改为 2——旧值是双份表的人工产物（MOCK 1 家 / BIZ 2 家），
  单表后两者同为 2 家，并断言 `MOCK.stores === BIZ.storesX`。
- 全量：`cd ~/workspace/game-dev/sandbox && ./test-all.sh`——Vitest 56/56，
  Playwright 冒烟 14/14，零 pageerror。
