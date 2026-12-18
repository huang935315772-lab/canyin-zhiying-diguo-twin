# SIM V2 阶段 2 · 顾客 Agent 实施规格（twin v1.9）

> 状态：规格稿（2026-12-10，系统组）。只做规格，不写业务代码、不拼版。
> 依据：`SIMV2-DESIGN.md`（§2.2、§3.2、§4.1、§5.2、§6、§7、§8）、`CUSTOMER-DESIGN.md`、
> `COMPETITION-DESIGN.md`、`DISH-DESIGN.md`、`DATA-ARCHITECTURE.md`，以及代码现状勘察
> （`sim.js` 1,678 行、`ledger.js`、`store.js`、`save.js`、`customer/customers.js`、
> `competition/rivals.js`、`dish/dishes.js`、`delivery.js`、`citystats.js`、
> `tests/unit/sim2-stage1.test.js`、`sim2-ledger.test.js`、`sim2-shadow.js`、
> `customer-invariants.test.js`、`competition-invariants.test.js`）。
> 线上基线：v1.8（md5 `8a936d8b60b2d093a83694de46ee01e4`）。阶段 0+1+4 已在 v1.4 落地。
> 存档 `TWIN_SAVE_FORMAT` 仍为 1，不改格式；老存档（v1.8）读入须懒种子补齐，不得丢档。
> 本规格所有定案值由系统组按设计稿推荐值定（用户已授权往后 20 个版本由主 agent 决定），
> 代码组按此执行，不必再上报；与设计稿冲突处以本规格 §9「定案裁决」为准。

---

## 0. 一句话：本批做什么、不做什么

**做**：把详细店（8 家 + 玩家新开店）的客流从「按店公式 + 聚合计数」换成「商圈需求事件 →
逐客选店 → 排队 / 流失 → 点单 → 出餐 → 结账 → 评价」的真事件链；聚合店（60 家）继续
走阶段 1 的每小时 1 批事件，不动。需求总量、选店分布、流失原因全部由事件汇总得出，
删掉事件就得不到数字（事件先有、数字后有）。

**不做**（见 §8）：顾客个体长期记忆、全城逐客、阶段 3 员工 Agent、回放 UI、
对手承接计数进 rivals 域（本批先上需求事件化 + 详细店选店，承接计数放 `sim2.cust`，
第二批再移交 rivals，见 §3.5）。

**关键设计裁决（先读，再开工）**：

1. **需求总量与 `expectedTraffic` 的关系——不许双算竞争**。`expectedTraffic` 的公式
   本批**一字不改**（仍是聚合店的结算依据、仍是七系统契约的注入口，见 §4）。
   但详细店的需求总量**不用** `expectedTraffic` 直接当人数：`expectedTraffic` 里已经
   乘了竞争系数 `comp`（对手压客流）和价格弹性 `_priceF`，而阶段 2 的选店效用里
   又要再算一次对手分流和价格——直接复用会把对手的损失算两遍。
   因此新增 `custDemandBase(store, day)`（§2.2）：只含座位 × 翻台 × 健康/日因子 /
   营销 × 菜单系数（售罄损失），**不含竞争、不含价格弹性、不含口碑系数**；
   口碑与价格、对手改由选店效用内的相对项重新分配（商圈内各店相对口碑高低决定
   谁多分、谁少分，总量由需求基数定）。商圈需求总量 = 该商圈各详细店需求基数之和。
   后果（必须接受并写进测试容差）：详细店到店人数不再逐日等于旧流水线的
   `expectedTraffic × 曲线`，改由选店分布决定；阶段 1 的对账恒等式
   （`Σ store.pay == revC`、`LEDGER.verify()`）不受影响，因为结算只吃结账事件，
   与需求怎么来无关。
2. **排队不进 `expectedTraffic` 缓存**。选店效用里的排队项随分钟变化，
   而 `expectedTraffic` 是按「店 + 天 + 健康 + 三系数」缓存的日级量；
   任何人不得把排队长度塞进缓存键（键会每 5 分钟失效，缓存即废）。排队只活在
   选店那一刻的实时读数里。
3. **逐客事件只进 Tier B，绝不进 Tier A**。`SIM._ev()` 会同时写 Tier A（`EVLOG.record` →
   `GAME.state.evlog`，进主存档）与 Tier B；逐客事件（`cust.choose/queue/order/leave/review`
   等，日均约 1.1 万条）走 `SIM._ev()` 会把主存档撑爆。阶段 2 必须新增 Tier B 专写
   通道（§2.5），逐客事件只进 `SIM2.tierB`（运行时环形缓冲 + `twin_evlog_v1` sidecar，
   7 天滚动，不上云）。进 Tier A 的只有日级汇总 `cust.daySummary`（每店每天 1 条）
   与 `city.signal` 的日级摘要（见 §2.5）。
4. **旗舰店逐客状态机是地基，不是特例**。`_flagshipTick` 已是可用的逐客状态机
   （排队→入座→点单→制作→出餐/配送→结账→离店，时长 3/8/1/35/20/1 分钟，
   容量关口座位 / 厨师并行 / 骑手，对象池 `_custPool`）。阶段 2 是把它**推广到
   全部 8 家详细店**（改名 `_custTick`），不是另写一套。`_flowStep` 的聚合计数
   只保留为「`CUST2` 未就绪时的回退」，就绪后详细店不再走它。

---

## 1. 模块 / 文件清单

### 1.1 新增文件

| 文件 | 内容 | 备注 |
|---|---|---|
| `sandbox/customer/cust2.js` | **阶段 2 唯一新业务模块**。顶部集中参数表（§2 全表，一个地方改数）；商圈分组与需求生成器；选店效用（logit）；逐客状态机推进（由 sim.js 调用）；耐心 / 流失；渠道分流（堂食 / 外卖 / 自提）；评价事件生成与日统计汇总；`CUST2` 对外对象与 `GAME.sel.cust2*` 薄代理；`cust2Ensure()` 懒种子 / 补齐 | 不直接往 `sim.js` 里堆大段；新逻辑全部进本文件。拼接时连同顶部常量块一起拼（AGENTS.md 规矩：只拼函数会报 `ReferenceError`）。就绪旗 `CUST2_READY`（`var`，仿 `CUST_READY` / `RIVALS_READY` 教训：函数声明会提升、`var` 不会，守卫只认它） |
| `sandbox/customer/CUST2-SPLICE.md` | 拼接说明：拼入顺序（`store.js` → `ledger.js` → `customers.js` → `rivals.js` → `dishes.js` → `cust2.js` → `sim.js`）、常量块范围、就绪旗位置、冒烟步骤 | 集成组按此执行；本规格不写拼接代码 |
| `sandbox/tests/unit/sim2-stage2.test.js` | 验收映射全部用例（§6 逐条对应，含午市高峰剧本、分布偏移统计断言、选店守恒、确定性、性能门） | 见 §6；命名与 `sim2-stage1.test.js` 对齐 |
| `sandbox/tests/unit/cust2-invariants.test.js` | 参数与纯函数不变式：效用单调性（价格升 / 排队长 → 被选概率不升；口碑升 → 不降）、耐心边界、渠道占比、守恒属性（fast-check） | 与 `customer-invariants.test.js` 同风格 |

### 1.2 修改文件（只改清单内的点，不动其余）

| 文件 | 改动点 | 禁止 |
|---|---|---|
| `sandbox/sim.js` | ① `_flowAll`：每 5 分钟切片先按商圈生成需求（调 `cust2DemandSlice`），再逐店推进；② 新增 `_custTick(store, minutes, assigned, …)`：由 `_flagshipTick` 推广，8 家详细店共用，旗舰店走同一函数（`flagshipId` 只保留为展示锚点，行为不再特例）；③ `_flowStep`：顶部加 `CUST2` 就绪守卫——就绪时详细店直接返回（不重复产客流），只留作未就绪回退；④ `_onDayBoundary`：日界末尾调 `cust2DayClose(day-1)` 生成 `cust.daySummary`（Tier A）并把日统计交接给口碑域（§3.4）；⑤ `SIM.reset()`：清 `sim2.cust` 运行时缓冲与逐客列表（防跨 reset 泄漏）；⑥ `SIM.setSeed()`：清 cust2 RNG 流（与天气 / 旗舰店流分开，见 §2.4） | 不改 `expectedTraffic` 公式与缓存键结构；不改 `settleDay`（只吃 `store.pay` / `agg.batch`，口径不变）；不改 `_emitPay` 的聚合语义（§2.5）；不改 `SIM.schedule/runDue/dispatch` 与事件堆；不改 `_storeCfg` 容量口径（`capCook = 厨师×2`、`qcap = max(4, round(seats×0.5))` 沿用） |
| `sandbox/ledger.js` | `sim2Ensure()`：补齐 `sim2.cust` 子域缺省（§2.1 形状），老存档无此字段时补，不丢档；不改 `LEDGER/EVLOG/SIM2` 其余语义 | 不改 journal 上限 4000、Tier A 30 天、Tier B 7 天 / 120,000 条、sidecar 键 `twin_evlog_v1` |
| `sandbox/store.js` | `GAME.state.sim2` 字面量注释补 `cust` 子域说明；`GAME.sel` 加薄代理 `cust2Today/cust2SegMix/cust2Queue/cust2LostToday`（只读委托，`CUST2` 未加载回退 0 / 空值，与 `sel.city*` 同款写法） | 不新增顶层域（`sim2.cust` 已在 `sim2` 内，不另起 `GAME.state.cust2`）；不改 `sim2` 其余字段 |
| `sandbox/save.js` | **原则上不动**。`GAME.state.sim2` 整体克隆已自动带走 `sim2.cust`；恢复段 `②j` 已有 `g.sim2` 整体恢复。只做一处核对：恢复后若 `sim2.cust` 缺字段，由 `cust2Ensure()` 在首次调用时补齐（与 `sim2Ensure` 同款手法），不在 save.js 里手写字段级补齐 | 不改 `TWIN_SAVE_FORMAT`（仍为 1）、不改 `twin_save_v1` 键、不把 Tier B 写进主存档 |
| `sandbox/customer/customers.js` | ① `custDayTick` / `_custDayStep`：信号源优先读阶段 2 日统计（§3.4），无日统计时回退现有 `_custCookAvgMin/_custLostRate` 估算；② `CUST.addImpulse` 的 `queue` / `slowCook` 日级触发保持**一天一店一次**（§3.4 去重），不因逐客事件多调 | 不改 `CUST_IMPACT` 矩阵值、不改 `repFactor` 公式、不改 `k=0.03/0.10`、时滞、宽容垫 0.5、钳制；不改 `custState()` 懒种子 |
| `sandbox/competition/rivals.js` | **第一批不动**。阶段 2 只读：`rivalPressureParts`（不用其系数，只读对手店清单 `state.stores` 的 `brandId/name/zone/kind/lat/lng/distKm/state/openDay/promoUntil/promoChannel` 与品牌 `priceIdx/quality/delivFocus`）、`rivalGetPriceFactor`（读本店 `priceFactor`） | 不改系数公式、不改 `pressure` 日重算、不新增 `rivals` 域字段（承接计数第二批再进，§3.5） |
| `sandbox/dish/dishes.js` | **第一批不动**。阶段 2 只读：`dishState().menu/trials/_soldout/menuVer`、`dishById`、`dishMenuFactor`（仍由 `expectedTraffic` 调，不由 cust2 调） | 不改 `DISH_PHASE2_TRAFFIC`（保持 `false`，§3.3）；不改归属与 `dishTakeFoodDeltaC` |
| `sandbox/delivery.js` | **不动**。复用 `delivFromFlow(store, d)`（外卖分流）、`delivSignFromFlow(store, ticket)`（外卖结账单点）、`delivDemandFactor()`（外卖需求率）、`delivTakeFoodCost`（结算并账，已在 `settleDay`） | 不改订单状态机、不改派单打分、不改成本核算 |
| `sandbox/citystats.js` | **不动**。只读信号：`cityDayFactor(day)`、`cityCurveFraction(day, min)`、`cityFlowCurve(day, min)`、商圈表 `CITY_TRADES`（天河 12.8 万 / 北京路 11.2 万 / 江南西 6.4 万 / 白云 5.1 万 / 大学城 4.6 万 / 科学城 3.1 万人次/日）与 `cityWeather(day)` | 不把 citystats 改成事件发布者（那是 §3.7 / 阶段 5 的事）；不新编城市数据 |
| `sandbox/tests/unit/sim2-shadow.js` | 加 `createCustWorld(seed)`：在 `createSim2World` 基础上再加载 `customer/customers.js`、`competition/rivals.js`、`dish/dishes.js`、`customer/cust2.js`（顺序同拼接顺序），并 `SIM.reset()` 后 `cust2Ensure()`；`shadowCheckLastSettle` 不改口径（仍断言 `Σ pay == revC` 等） | 不改影子对账口径本身；不把影子双跑做成生产双引擎 |

### 1.3 不碰的文件（写死，防顺手改）

`twin.html`（集成组拼版，系统组 / 代码组不直接改）、`save.js` 除 §1.2 外、
`ledger.js` 除 `sim2Ensure` 补齐外、`store.js` 除 §1.2 外、手机游戏仓库（V23 已封存）、
`finance/` 十文件、`bank/`、`credit/`、`capital/`、`life.js`、`talent.js`、
`delivery.js`、`citystats.js` 全文。

---

## 2. 集中参数表（全部数值参数，一处定案）

> 位置：`sandbox/customer/cust2.js` 顶部 `CUST2_*` 常量区。以后改数只改这里，
> 不许把数字散进函数体。表中「来源」栏写清每一项是沿用已定案值、设计稿推荐值，
> 还是本规格新定案（新定案值由系统组按推荐值定，已定）。

### 2.1 状态形状（`GAME.state.sim2.cust`，懒种子补齐）

```js
sim2.cust = {
  seeded: false,          // cust2Ensure() 置 true；老存档无此域时补齐
  rngState: 0,            // 顾客 RNG 流状态（种子派生，见 §2.4；不存 Math.random）
  zones: {},              // zoneKey -> { stores: [storeId...], center: [lng, lat] }，首次推进时建
  demandAcc: {},          // zoneKey -> 小数进位累加器（需求按 5 分钟切片累加，仿 _flowStep 的 acc）
  dayStats: {},           // day -> storeId -> { arrivedBySeg, paidBySeg, lostBySeg, lostReason,
                          //   rivalBySeg, noVisitBySeg, waitSumMin, waitN, reviewSum, reviewN, revC }
                          // 只留近 7 天（与 Tier B 窗口对齐），日界滚动
  rivalCaptured: {},      // day -> brandId -> { office, student, family, tourist, total }（第一批暂存处，§3.5）
  daySummaryDone: -1,     // 已生成 cust.daySummary 的日期（日界去重）
  _day: -1                // 日推进幂等基线（仿 custState()._day / dishState()._day）
}
```

逐客个体对象（复用 `SIM._custPool` 对象池，字段在字面量一次建好，不运行时加属性）：

```js
{ id, seg,            // 'office' | 'student' | 'family' | 'tourist'
  state, t,           // 'queued' | 'seated' | 'ordered' | 'cooking' | 'ready' | 'eating' | 'takeaway' | 'delivering' | 'paying' | 'left'
  delivery,           // true = 外卖（走 delivSignFromFlow）；false = 堂食 / 自提
  channel,            // 'dine' | 'deliv' | 'takeaway'
  ticket,             // 客单价（分计价基础：AVG_TICKET × priceFactor，见 §2.3）
  storeId, rivalId,   // 二选一：选了本店 / 选了对手店（对手只记承接，不建个体）
  patienceMin,        // 耐心阈值（分钟，见 §2.3）
  waitMin,            // 已等分钟（排队 + 等位累计）
  arriveMin,          // 到达时刻（day*1440+min，用于等候计时与评价）
  causeSeq,           // 引发本顾客的 cust.demand 事件 seq（因果链用）
  cookMin,            // 本单制作时长（本批恒 8 分钟旗舰口径；阶段 3 厨师个体后改由厨师算）
  dishId }            // 点的菜（只记主菜 id 供评价与归属抽查；销量归属仍走 dishDayTick 现有口径，不另算）
```

`flowState` 复用字段（不新增 flow 字段）：`queue/seated/toCook/cooking/ready/delivering/
served/paying/paid/lost/arrived/todayArrived/todayPaid/todayRev/todayDeliv/customers`
——`customers` 列表从旗舰店一家扩展到 8 家详细店；`f.customers` 为 null 时 `_custTick`
首次建空数组。`f.lost` 与 `f.todayArrived` 的语义保持阶段 1 不变（§2.6 守恒式）。

### 2.2 需求生成（商圈级 `cust.demand` 事件）

| 参数 | 定案值 | 来源 / 说明 |
|---|---|---|
| 需求基数 `custDemandBase(store, day)` | `seats × 4.5 × trafficFactor(day, health) × menuF`，其中 `menuF = dishMenuFactor(store, day)`（现行一期值：只有售罄损失，`DISH_PHASE2_TRAFFIC=false`） | 新定案。`4.5` 与 `trafficFactor`（健康 / 周末 / 天气 / 季节 / 节假日 / 营销 1.08）沿用 `SIM` 现行口径；**不含**竞争系数、不含价格弹性、不含 `repFactor`（理由见 §0 裁决 1）。停业整顿 / 装修中 / `crisisClosedUntil` 覆盖日返回 0（与 `expectedTraffic` 同口径） |
| 商圈划分 `zoneKey` | 门店 `zone` 字符串归一化（去「商圈」后缀、去空白）；无 `zone` 的店按 `city` 分组；对手店按其 `zone` 归组 | 新定案。复用 `CUST_ZONE_RULES` 的关键词映射做归一化，不另起商圈表 |
| 商圈中心 | `citystats` 商圈表中心坐标（天河 `[113.325, 23.135]`、北京路 `[113.267, 23.128]`、江南西 `[113.317, 23.095]`、白云 `[113.273, 23.285]`、大学城 `[113.360, 22.950]`、科学城另表）；无对应商圈时用该商圈各店坐标均值，无坐标时用 `[0,0]` 占位并走距离回退（§2.3） | 沿用 citystats 现成数，不新编 |
| 需求时段形状 | 总量仍走 `SIM._curvePerMin[hour]`（午 11–13、晚 17–20 双峰，归一化后和为 1）；**只改构成不改总量** | 沿用 `SIM.HOUR_CURVE`。二期分时段曲线（CUSTOMER §5.2）不在本批做 |
| 客层构成 | 该商圈各店 `custMixOf(store)` 按需求基数加权平均；新店未种子时用全市平均构成（上班族 0.32 / 学生 0.18 / 家庭 0.32 / 游客 0.18） | 沿用 CUSTOMER §2.1（`custMixOf` 与 `CUST_CITY_AVG_MIX` 现成） |
| 时段客层权重 `CUST2_SEG_HOUR_W[slot][seg]`（只改构成、不改总量，权重归一化后使用） | `lunchWd`（工作日 11–13）：上班族 1.6、学生 1.0、家庭 0.7、游客 1.0；`dinner`（17–20）：上班族 1.0、学生 1.2、家庭 1.4、游客 1.0；`weekend`（周六日全天）：上班族 0.4、学生 1.1、家庭 1.5、游客 1.2；`night`（20–23）：上班族 0.5、学生 1.3、家庭 0.8、游客 0.9；`other`：全 1.0；节假日（`holidayFactor>1` 的日子）：游客再 ×1.5 | 新定案。周末权重取 CUSTOMER §5.2 已定口径（上班族 ×0.4、家庭 ×1.5）；其余为本规格按设计稿「上班族午市尖锐、家庭周末高、学生夜宵」描述定的推荐值 |
| 天气 / 节假日 | 不另设需求天气系数。天气已在 `trafficFactor` 的 `_dayFactor` 里（`SIM.weatherFactor`）；节假日已在 `holidayFactor` 里。`city.signal` 事件只记录当时的天气 / 节假日 / 商圈人流快照（见 §2.5），不另乘系数 | 新定案：防双算。`SIM.weatherFactor` 与 `cityWeather` 是两套 RNG，本批不统一（缺口见 §7-⑤），需求侧只认 `SIM` 那套 |
| 需求事件粒度 | 每商圈每 5 分钟 1 个 `cust.demand` 事件（与 `_flowAll` 切片对齐）；`payload = { zone, segCounts: {office, student, family, tourist}, total, base }`；`causeSeq` = 当日当商圈 `city.signal` 的 seq | 新定案。日事件量：约 6 商圈 × 288 切片 ≈ 1,700 条/日（Tier B，见 §2.5 体积账） |
| 需求小数进位 | 沿用 `_flowStep` 的 `acc` 做法：每切片 `acc += 基数 × curvePerMin × 5`，`n = floor(acc)`，余数留到下一切片；`n` 即本切片需求人数 | 沿用现行口径，保证快进 1 天与逐 5 分钟推进同一天结果一致（§6 确定性用例） |
| 需求事件与到店的关系 | `cust.demand` 只记「想来商圈的人」，不等同到店；到店 = 选店后选了本店的人（`cust.choose`），见 §2.6 守恒式 | 设计稿 §3.2 原意；本批首次把两者分开记 |

### 2.3 选店效用（logit，逐客现算）

效用函数（本店与对手店同式，分母只差候选集；效用单位统一为 logit 单位）：

```
U(store, seg) = U_DIST + U_PRICE + U_REP + U_BRAND + U_QUEUE + U_DISH + U_AFFIN
P(store) = exp(U / TAU) / Σ_candidates exp(U / TAU)        （TAU 见下表）
```

| 参数 | 定案值 | 来源 / 说明 |
|---|---|---|
| 温度 `CUST2_TAU` | 0.30 | 新定案。效用差 0.3 ≈ 选择比 e 倍；差 1.0 时强店约占 96% 权重，弱店仍有尾巴（不许出现「一家店吸走全部」） |
| 距离 `U_DIST = -CUST2_W_DIST × distKm`，`CUST2_W_DIST = 0.8` | 本店 `distKm` = 门店坐标到商圈中心距离（`geobase` / `cityreal` 坐标；无坐标回退 0.5 km）；对手店 `distKm` = 其 `distKm` 字段（锚点店距离，现成）或由双方坐标现算；同商圈本店之间距离差通常 < 1 km，本项主要拉开「本店 vs 对手贴身店」 | 新定案。距离分档与竞争稿 §6.1 的 0.5/1/2 km 档同尺度，但本批是连续值，不套档 |
| 价格 `U_PRICE = -CUST2_W_PRICE × segPriceSens[seg] × (price - 1)`，`CUST2_W_PRICE = 2.0` | `price`：本店 = `rivalGetPriceFactor(store)`（0.85/0.9/1.0/1.1 四档）；对手 = 品牌 `priceIdx`（味先生 0.85 / 老广记 0.95 / 粤陈记 1.15 / 点都德 1.0）。`segPriceSens`：上班族 1.0、学生 1.8、家庭 0.7、游客 0.4 | 新定案。价格敏感分层取 CUSTOMER §2「学生高、上班族中、家庭中低、游客低」；系数 2.0 的量级：学生遇 1.15 的粤陈记（价差 0.15）扣 0.54，约等于口碑差 18 分的量 |
| 口碑 `U_REP = CUST2_W_REP × (rep[store][seg] − 65)`，`CUST2_W_REP = 0.03`，仅本店 | `rep` 读 `customers` 域当日值（0–100，`custState().rep`）；未加载口碑域时取 65（开局中位近似值，不读 `rating` 现算）。对手店无 `rep`，本项为 0（中位先验），改由品牌项补 | 2026-12-10 口径裁决（中心化）：原 `+0.03×rep` 对 rep=45 的店给出 +1.35、对手为 0，效用 gap 约 1.7、本店占比 0.994，价格与试卖项被淹没，B3「对手贴身开店、锚点到店 −8~−20%」无法达成（对手只能抢约 0.6%）。中心化后 rep=65 时本项为 0、rep=45 时为 −0.6，与对手同处一个尺度。0.03 的量级：口碑差 20 分 ≈ 效用差 0.6，与距离 0.75 km 相当 |
| 品牌 `U_BRAND` | 本店：`0.02 × (brandRep(seg) - 65)`，钳 ±0.3（`brandRep` 为 `GAME.sel.brandRep` 现成派生）；对手：`0.02 × (quality - 70)`，钳 ±0.3（`quality` 为品牌现成字段） | 新定案。品牌只做小幅修正，不许一家店靠品牌碾压；新店继承品牌口碑 ×0.9 的口径已在口碑域（CUSTOMER §4.3），此处不重复 |
| 排队 `U_QUEUE = -CUST2_W_QUEUE × (queueLen / qcap)`，`CUST2_W_QUEUE = 1.8` | `queueLen` = 该店当前 `flowState.queue`（含正在排队的逐客数）；`qcap` = `_storeCfg` 的 `max(4, round(seats×0.5))`；对手店排队未知，取 0.3（「对手店也要排队」的固定先验，不读对手内部状态） | 新定案。这是 §6 午市高峰反馈环的源头：排队越长，后来者越不选这家。1.8 的量级：排满时扣 1.8，约等于口碑差 60 分，足够让分布可观测偏移（§6 用例 C2） |
| 菜品 `U_DISH` | 试卖店加成：该店正在试卖某道菜（`dishState().trials[d].storeIds` 含本店）时，学生 +0.40、游客 +0.40、上班族 +0.15、家庭 +0.25；爆款 / 新品全网加成**不进**效用（全网菜单对所有店相同，进效用不改变分布，只进需求总量——而总量侧菜单系数一期只有售罄损失，见 §3.3） | 新定案。分层吸引力取 CUSTOMER §7.2 / DISH §7 的「新菜先吸引游客和学生」；试卖是唯一「某家店独有」的菜品信号 |
| 对手客层亲和 `U_AFFIN`（仅对手店） | 粤陈记：上班族 +0.10、学生 −0.10、家庭 +0.20、游客 +0.30；味先生：上班族 +0.10、学生 +0.40、家庭 0、游客 −0.10；老广记：上班族 +0.15、学生 0、家庭 +0.25、游客 +0.10；点都德：上班族 +0.25、学生 +0.10、家庭 0、游客 +0.15 | 新定案。取 COMPETITION §1「四家性格」与 CUSTOMER §1「四个对手各有主攻客层」：粤陈记抢高客单 / 游客，味先生抢价格敏感学生，老广记抢家庭，点都德抢上班族外卖（堂食选店里只计上班族项） |
| 候选集 | 同商圈本店详细店（营业中）+ 该商圈 2 km 内营业中对手店（`state.stores` 里 `state==='营业中'` 且 `openDay <= day`）；筹备中对手店不在候选集（看得见、选不着，与 COMPETITION §2.3 地图虚线圈口径一致） | 新定案。2 km 与竞争稿促销半径同值 |
| 不去选项 | 本批**不设**「干脆不去」选项（`U0 = -∞`）。每个需求必选一家本店或对手店 | 新定案（§0 裁决 1 的推论）。设了不去选项，到店总量会再打折，与需求基数的标定打架；「未消费离开」只记排队流失与对手承接两类（§2.6） |
| 噪声 | Gumbel 噪声：`u ~ custRng()`，噪声项 `-TAU × ln(-ln(u))`，`u` 钳 `[1e-9, 1-1e-9]` | 新定案。logit 的标准做法；噪声源必须是顾客 RNG 流（§2.4），禁 `Math.random` |

**效用单调性（测试硬约束）**：价格升 → 被选概率不升；排队长 → 不升；口碑升 → 不降；
距离远 → 不升；对手亲和只改变相对分布，不改变商圈总需求（§6 用例组 B）。

### 2.4 耐心、渠道、评价、状态机时长

| 参数 | 定案值 | 来源 / 说明 |
|---|---|---|
| 耐心 `CUST2_PATIENCE_MIN[seg]`（排队等候上限，分钟） | 上班族 10、学生 15、家庭 18、游客 25；每人再 ×(0.8 + 0.4×rng)（±20% 个体抖动，顾客 RNG 流） | 新定案。取 CUSTOMER §2「上班族最看重出餐速度、游客最不赶时间」；上班族 10 分钟与口碑域出餐慢线 16 分钟拉开（排队等 10 分钟就走，不必等到出餐慢） |
| 流失原因 `lostReason` | `queue_full`（到店时 `queue >= qcap`，当场走）、`wait_timeout`（排队中超耐心）、`soldout`（本批不单独记：售罄只进菜单系数与日统计备注，不产生逐客流失事件） | 新定案。原因只记这两类，`dayStats.lostReason` 按 `{queue_full, wait_timeout}` 分桶 |
| 渠道占比 `CUST2_CHANNEL[seg]`（堂食 / 外卖 / 自提） | 上班族：堂食 0.45 / 外卖 0.45 / 自提 0.10；学生：0.55 / 0.30 / 0.15；家庭：0.80 / 0.15 / 0.05；游客：0.90 / 0.05 / 0.05 | 新定案。取 CUSTOMER §2「上班族外卖占比最高、家庭堂食为主、游客基本不点外卖」与现行外卖分流 0.30（`_flowStep` 的 `m×0.3`）的加权均值；全店外卖占比仍落在 0.25–0.35 区间，与现行实测一致 |
| 外卖需求率 | 仍乘 `delivDemandFactor()`（复购因子）与天气外卖加成 `SIM._wxDelivBoost`（雨天 1.15–1.35，现行口径）——渠道抽签后，外卖人数再按此率缩放，缩放掉的人改堂食（不凭空消失，保证守恒） | 沿用现行口径。缩放改道不改总量：外卖转堂食，不是需求消失 |
| 状态机时长（分钟） | 点单 3、制作 8、上菜 1、用餐 35、配送 20、结账 1；自提：点单 3、制作 8、取餐 1、结账 1（不占座位、不经过用餐 35 分钟） | 沿用 `_flagshipTick` 现行时长。自提是唯一新增支路（旗舰店原只有堂食 / 外卖） |
| 容量关口 | 座位 `seats`、厨师并行 `capCook = 厨师×2`、骑手 `riders`，均取 `_storeCfg`；自提不占座位但占厨师；外卖占厨师与骑手，不占座位 | 沿用 `_storeCfg`。阶段 3 厨师个体化之前，制作时长恒 8 分钟（`cookMin=8`），不随厨师疲劳变 |
| 客单价 `ticket` | `AVG_TICKET(¥33) × priceFactor(store)`，整数分结算（`Math.round(ticket×100)`）；对手店客单价不记玩家账 | 沿用 `SIM.AVG_TICKET` 与 `_flowStep` 的 `rivalGetPriceFactor` 口径 |
| 评价生成 | 每位结账顾客生成 1 条 `cust.review`（Tier B）；评分 `stars = clamp(round((4.2 - waitPenalty - pricePenalty + segBias + noise) × 2) / 2, 1, 5)`，其中 `waitPenalty = max(0, waitMin - 10) × 0.04`（等 10 分钟以上每多 1 分钟扣 0.04 星）、`pricePenalty = max(0, priceFactor - 1) × 1.0`、`segBias`：学生 +0.1、游客 −0.1、其余 0、`noise = (rng - 0.5) × 0.6`；评分 ≤2 的进投诉口径只由口碑域日统计汇总后按 CUSTOMER §5.3 的既有通道记（本批不由 cust2 直接写 `complaints`） | 新定案。评分公式只用于 Tier B 评价事件与日统计 `reviewSum/reviewN`；口碑域的评价生成（`BIZ.reviews` 每日 0–2 条）与投诉汇入仍走 `custDayTick` 现有逻辑，不双记 |
| 评价采样进界面 | 界面只展示日统计聚合（§5），不逐条展示 1,900 条评价；`BIZ.reviews` 的每日 0–2 条仍由 `custDayTick` 按最强信号生成（现行口径） | 沿用 CUSTOMER §5.4 |

### 2.5 事件、日志分级与 RNG

| 参数 / 规则 | 定案值 | 来源 / 说明 |
|---|---|---|
| 新增事件种 `kind` | `city.signal`（商圈信号快照）、`cust.demand`（商圈需求）、`cust.choose`（选店结果）、`cust.queue`（入队）、`cust.order`（点单，含渠道）、`cust.leave`（流失，含原因）、`cust.pay`（逐客结账，Tier B 明细）、`cust.review`（评价）、`cust.daySummary`（日汇总，唯一进 Tier A 的顾客事件） | 新定案。`store.pay`（阶段 1 已有，结算唯一来源）与 `agg.batch` 口径不变；`cust.pay` 是 `store.pay` 的明细来源，不另立结算口径 |
| `causeSeq` 链（§6 剧本的骨架） | `city.signal(seq S0)` → `cust.demand(S0)` → `cust.choose(demand.seq)` → `cust.queue / cust.leave(choose.seq)` → `cust.order(queue.seq)` → `cust.pay(order.seq)` → `cust.review(pay.seq)`；`cust.daySummary` 的 `causeSeq` 为当日首个 `cust.demand` 的 seq | 新定案。`seq` 由 `SIM2.nextSeq()` 分配（与 journal / evlog 共用序号空间，ledger.js 现成）；调度器外事件（需求 / 选店不在 `SIM.queue` 里）由产生方在生成时取号，禁止事后补号 |
| Tier A / Tier B 分流 | Tier A（`GAME.state.evlog`，30 天）：只有 `cust.daySummary`（每店每天 1 条，`payload` 为当日 `dayStats` 摘要）；Tier B（`SIM2.tierB` + sidecar，7 天 / 120,000 条）：其余全部逐客事件与 `city.signal` / `cust.demand` | 新定案（§0 裁决 3）。体积账：逐客事件约 1,900 单/日 × 平均 5 条 ≈ 9,500 条/日（设计稿 §4.1 同量级），元组约 40B → 约 380KB/日，7 天约 2.7MB sidecar，在预算内；`cust.demand` 约 1,700 条/日已含在内（需求事件不按人记，按切片记） |
| Tier B 专写通道 | 新增 `SIM._evB(kind, storeId, payload, causeSeq)`（或等价的 `EVLOG.recordTierB` 包装）：只 `push SIM2.tierB`（经 `EVLOG.recordTierB` 做 7 天滚动与 120,000 条上限），**不调** `EVLOG.record`、不进 `GAME.state.evlog`、不 `JSON.parse(JSON.stringify())` 全量克隆（Tier B 事件 `payload` 只存必要字段，见下） | 新定案。`SIM._ev()` 现行实现会调 `EVLOG.record`（Tier A）并双推 `SIM2.tierB` 与 `SIM._tierB` 两份缓冲——阶段 2 不得复用它写逐客事件（§7 缺口 ②）。`payload` 字段上限：`choose` 只存 `{seg, storeId/rivalId, uTop2}`，不存全候选效用表 |
| `cust.pay` 与 `store.pay` 的关系 | 逐客结账时**不逐人调** `_emitPay`（`_emitPay` 内含 `SIM._ev` → Tier A，逐人调会把 Tier A 打爆）；改为每 5 分钟切片末按店汇总一次：`_emitPay(store, paidCountInSlice, sumAmountC)`（与 `_flowStep` 现行按步汇总同口径）。`cust.pay`（Tier B 明细）与 `store.pay`（Tier A 结算）按「店 + 日」汇总逐分相等（§6 用例 A3） | 新定案。阶段 1 的 `SIM._payEvents`（近 3 天）与 `SIM._payAgg` 结构不变。**汇总口径与总账入账口径是两回事**（2026-12-10 口径裁决 A3/A4）：汇总口径 `_payAgg == revC`（全量，含已签收外卖菜品金额，`lastSettle.rev` 与报表口径不变）；总账入账口径 `rev_store` 入账 = `revC − 已签收外卖菜品部分`（外卖菜品金额签收时已由 `_delivSettle` 经 `money.earn` 入过一次现金/总账，结算不再重复入账；配送费不在 `revC` 里，只走签收那一笔）。对账时 `journalDaily[D+1].rev_store.inC == Σ(revC − delivC)`，另见 §2.6 结算守恒 |
| RNG 流 | 顾客专用流 `custRng`：种子 `hash(SIM.seed, day, zoneKey)`（`_simRng` 同款 mulberry32，不许 `Math.random`）；每商圈每 5 分钟切片取一次流（需求客层抽签、效用噪声、耐心抖动、渠道抽签、评价噪声共用同一流、按固定顺序取数）；与旗舰店流（`seed×31 + id×7919 + day`）、天气流（`seed + day×13 + 5`）互不干扰 | 新定案。`SIM.setSeed()` 必须重置顾客流；快进 1 天（一次 `tick(1440)`）与逐 5 分钟推进同一天，顾客流取数顺序必须一致（§6 确定性用例 D2 的硬条件） |
| `city.signal` 内容 | 每商圈每小时 1 条（Tier B）：`{ zone, flowBase（商圈表 flow 值）, weather（SIM.weatherFactor）, dayFactor（_dayFactor.all）, curveH（_curveNorm[hour]） }`；不在每小时重复生成需求基数，只供 `cust.demand` 挂 `causeSeq` 与事后解释 | 新定案。城市信号是快照，不是需求乘数（防与 `trafficFactor` 双算） |
| 日统计 `dayStats` | 在顾客推进时累计（不另扫事件）：`arrivedBySeg/paidBySeg/lostBySeg/rivalBySeg/noVisitBySeg`（后者本批恒 0，留字段）、`lostReason{queue_full, wait_timeout}`、`waitSumMin/waitN`（平均等候）、`reviewSum/reviewN`、`revC`（与 `_payAgg` 同源复核） | 新定案。`cust.daySummary` 的 `payload` 即该店当日 `dayStats`；`custDayTick` 优先读它（§3.4） |

### 2.6 守恒式（代码与测试的共同判据）

```
商圈日守恒（§6 用例 C1/C3）： Σ_切片 demand.total(zone, day)
  == Σ_本店 arrived(zone, day) + Σ_对手 rivalCaptured(zone, day)      （本批无不去选项）
到店守恒： arrived(store, day) == paid(store, day) + lost(store, day) + 在店未结账(store, 日界时)
  （日界时仍在店内的顾客：状态机跨日继续，不计入当日 lost，次日结账时计入次日 paid；
   测试断言时取「paid + lost + 期末在店」三项和）
结算守恒（阶段 1 已有，本批不破坏）： revC(store, day) == Σ store.pay(store, day)
  == Σ cust.pay 明细(store, day)（Tier B 汇总，逐分）
```

---

## 3. 七系统契约核对表（按 SIMV2-DESIGN.md §5.2 逐条）

> 核对方法：每条写「保留方式 + 阶段 2 的改动点 + 回归用例」。契约专项测试
> 在 `sim2-stage1.test.js`「七系统契约专项」已有 5 项，本批在 `sim2-stage2.test.js`
> 里复用同一夹具追加，不另起夹具。

| # | 契约（§5.2 原文口径） | 阶段 2 保留方式 | 阶段 2 的咬合 / 改动 | 回归用例 |
|---|---|---|---|---|
| 1 | 竞争：系数乘入 `SIM.expectedTraffic`（下限 0.72）；收入侧 `priceFactor` 消费点（`sim.js:1015/889` 两处语义，即 `_flowStep` 结账与 `_flagshipTick` 结账）；`RIVALS.trafficFactor` 纯函数接口 | `expectedTraffic` 公式、缓存键、`f._expCompV` 子缓存一字不动；`_custTick` 结账仍用 `AVG_TICKET × rivalGetPriceFactor(store)`；`RIVALS.trafficFactor` 不调、不改 | **咬合**：详细店需求基数排除 `comp`（§0 裁决 1），对手分流改由选店效用实现；聚合店仍走 `expectedTraffic` 的系数口径。对手店清单只读 `rivals.js` 状态，不调 `rivalDayTick`、不写 `pressure` | S1 契约用例（复跑）+ S2 用例 B3（对手开业后详细店到店下降、聚合店系数不变） |
| 2 | 口碑：`CUST.repFactor(store)`（0.78–1.15）与竞争系数同点乘入；实时流量与午夜结算共用 `expectedTraffic` 的对账口径；排队流失信号（`flowState.lost`）由 SIM 在日界清零前转交 `CUST.addImpulse`（CUSTOMER-SPLICE 预告接法，阶段 1 已落实） | `repFactor` 公式、缓存键（`repKey = round(repF×1000)`）不动；`_onDayBoundary` 开头的流失交接循环（流失率 >12% → `CUST.addImpulse(…, 'queue')`，pending 去重）不动 | **咬合**：选店效用读当日 `rep[store][seg]`（分层口碑，不是综合口碑）；日统计把流失按客层分桶，口碑域日级 `queue` 冲击仍一天一店一次（§3.4），不因逐客流失多记；`_custLostRate` 回退口径保留 | S1 契约用例（复跑）+ S2 用例 E1（排队流失 >12% 次日该店上班族层口碑下降、他层不动） |
| 3 | 菜品：菜单系数在 `expectedTraffic` 与营销系数并列乘入；`settleDay` 的 `foodC` 并账行加菜品配方差额（与 `delivTakeFoodCost` 并列，整数分）；`dishDayTick` 按「刚结束那天」的真实结账数归属——V2 里结账数来自事件汇总，口径不变 | `expectedTraffic` 的 `menuF` 子缓存与 `menuVer` 键不动；`settleDay` 的 `foodC` 行不动；`dishDayTick` 仍挂 `GAME.on('time')`、仍读 `SIM.lastSettle` / `_payAgg` 的结账数 | **咬合**：试卖店选店加成（§2.3 `U_DISH`）是本批唯一的「菜品 → 选店」通道；爆款 / 新品不进效用（§3.3）；售罄仍走 `menuF` 的需求损失（`DISH_MENU_F` 钳 0.92–1.12）；`dishDayTick` 的归属输入改由 `_custTick` 的逐客结账汇总提供（仍是 `todayPaid` 计数，字段名不变） | S1 契约用例（复跑）+ S2 用例 E2（试卖店学生 / 游客到店占比上升、他店同层不升） |
| 4 | 银行：自订 `GAME.on('time')` 日界、逐日补跑、按合同 `lastInterestDay` 计息；与 op385 计息先后（op385 先、银行后）；不读 SIM 内部状态 | 不动 `bank.js`；阶段 2 不新增 `GAME.on('time')` 订阅（顾客日界走 `SIM._onDayBoundary` 内的 `cust2DayClose`，不另订 `time` 事件，防订阅顺序漂移） | 无咬合。顾客结账现金仍走 `settleDay` 的 `rev_store` 总账行进 `LEDGER`，银行读的仍是日界后的现金，不读顾客个体状态 | S1 契约用例（复跑，`GAME.on('time')` 四系统日界标记推进） |
| 5 | 信用：日界巡查银行贷款与税务事实；`creditInvoiceCap` 只供读数、一期不回压 `SIM.calcTax`（V2 不动此约） | 不动 | 无咬合 | S1 契约用例（复跑） |
| 6 | 资本：与 SIM 同级、自订 `time` 日界、共用时间与种子口径；创始人薪酬挂 SIM 发薪链——V2 发薪单据生成时按 CAPITAL-SPLICE §2.5 的一行守卫调用接入，薪酬流水只记 capital 域、SIM 侧不另记（防双算） | 不动 `SIM.disbursePayroll` 与守卫行；顾客系统不碰发薪 | 无咬合 | S1 契约用例（复跑） |
| 7 | 估值：日界滞后一日读 `SIM.lastSettle` 采月度快照（`source:'live'`）——V2 的 `lastSettle` 必须继续产出同形状（`day/rev/profit/perStore`），数据源改为日结单汇总 | `SIM.lastSettle` 形状不动（`_onDayBoundary` 仍产 `{day, rev, profit, orders, perStore, prevRev, prevProfit, topStore, warnCount}`）；`perStore` 元素仍含 `revC/profitC` 分字段 | 详细店 `perStore.revC` 的来源从聚合计数结账改为逐客结账汇总，数值口径（整数分）不变；估值快照读到的仍是同一形状 | S1 契约用例（复跑）+ S2 用例 A3（`Σ cust.pay == Σ store.pay == revC`） |
| 8 | 配送契约：`deliveryTick` 挂 tick 推进、`delivSignFromFlow` 单点入现金、`delivTakeFoodCost` 结算并账——三点全保留，V2 只把其事件转发进 evlog、净现金日汇总进总账 | `SIM._advance` 末尾的 `deliveryTick(m)` 调用不动；`_custTick` 外卖结账仍走 `delivSignFromFlow(store, ticket)`（与 `_flagshipTick` 同款），不另调 `_emitPay`（防双算）；`delivTakeFoodCost` 仍在 `settleDay` 的 `foodC` 行 | **咬合**：外卖渠道占比改由 §2.4 的分层渠道表决定（取代 `_flowStep` 的固定 0.3），但 `delivDemandFactor()` 与天气加成仍乘在外卖人数上（改道不改总量，§2.4）；`dlv.summary` 日汇总单据口径不动 | S1 契约用例（复跑，配送三接点函数存在）+ S2 用例 A4（外卖单 `delivSignFromFlow` 恰一次、堂食单 `_emitPay` 恰一次、无双算） |

### 3.1 阶段 2 与三系统咬合的方式（用户原话：三系统互咬）

| 咬合线 | 机制（本批实现） | 不做的事 |
|---|---|---|
| 对手抢客层（竞争 × 顾客） | 对手店进入选店候选集（§2.3）；需求总量不变，对手分走的是**份额**，不是口碑：`cust.choose.rival` 只记承接计数（`sim2.cust.rivalCaptured`，按品牌 × 客层），不调任何一店的 `rep`（CUSTOMER §4.4 影响矩阵「对手开店」行四层冲击全为 0 的口径）；对手促销 / 开店压低到店后，出餐与排队信号变差，再经口碑域目标值间接传导进口碑（CUSTOMER §7.1 一期口径） | 不做 CUSTOMER 二期的「对手份额转移」自动口碑扣减；不改 `rivalPressureFactor`；不把承接计数写进 `rivals` 域（第二批，§3.5） |
| 新菜对不同客层吸引力不同（菜品 × 顾客） | 两条通道：① 试卖店选店加成（学生 / 游客 +0.40，§2.3）；② 爆款新菜上架的口碑通道（已存在：`CUST_IMPACT.hitDish` 学生 / 游客 +4、上新 14 天内目标值学生 / 游客 +5，CUSTOMER §4.4/§4.2），本批不改值，只把触发源从「菜品域调 `noteNewDish`」明确为「`dishDayTick` 判定爆款 / 上架后由菜品域现有调用点触发，cust2 不另触发」 | 不做 DISH 二期的爆款客流拉动（`DISH_PHASE2_TRAFFIC` 保持 `false`，菜单系数一期只含售罄损失）；不做「爆款被模仿满 12 天」的选店侧衰减（模仿计时仍在菜品域，`imitatedDay` 现成） |
| 不同客层评价权重不同（口碑 × 顾客） | 评价事件按客层记 `reviewSum/reviewN`（§2.4 公式：等候惩罚对上班族最敏感——耐心最短，等同样久扣分最多；学生评分基线 +0.1）；口碑域日统计读 `dayStats` 后，`_custDayStep` 的目标值信号（出餐 / 排队 / 卫生）仍按 CUSTOMER §4.2 的分层权重算（出餐信号上班族权重最大、卫生信号家庭权重最大），不另起一套权重 | 不做「某层评价直接改某层口碑」的逐客直通（评价只进日统计，口碑仍走日级目标值 + pending 时滞的老路，防高频抖动） |

### 3.2 `time` 日界订阅（契约第 4–7 条的时序）

- 阶段 2 **不新增** `GAME.on('time')` 订阅。顾客日界只有两处：① `SIM._onDayBoundary`
  内末尾的 `cust2DayClose(day-1)`（生成 `cust.daySummary`、滚动 `dayStats`、清在店跨日
  顾客的 `waitMin` 累计口径）；② 口碑 / 菜品 / 银行 / 信用 / 资本 / 估值六个现有
  `GAME.on('time')` 订阅保持原样。
- 时序陷阱（已勘察实证）：`SIM._advance` 跨午夜时先调 `SIM.data.setDay()`（经 `gDay`
  代理 `emit('time')`，六个订阅先跑），**再**调 `SIM._onDayBoundary()`（结算昨日）。
  因此 `custDayTick(day)` 跑在 `settleDay(day-1)` 之前，它读的「刚结束那天」信号
  必须是 `dayStats[day-1]`（已累计完）而不是 `SIM.lastSettle`（当时还是旧值）。
  `cust2DayClose` 必须在 `custDayTick` 之后仍能读到 `dayStats[day-1]`——即
  `dayStats` 的滚动清理不得放在 `cust2DayClose` 里清掉 `day-1`，清理只清 `day-8` 及更早。
- 快进多日（`tick(43200)`）时 `GAME.on('time')` 逐日触发（`setDay` 每次跨日都 emit），
  `custDayTick` / `dishDayTick` / `rivalDayTick` 的逐日补跑口径不变；`cust2` 的
  需求生成按切片推进，不走 `time` 订阅，不补跑。

### 3.3 菜品二期开关 `DISH_PHASE2_TRAFFIC` 保持 `false` 的理由

`dishMenuFactor` 全量（含爆款拉动 +4%–+10%、新品 +1%）是**全网菜单级**系数，
进 `expectedTraffic` 后对所有店同乘；阶段 2 的分层吸引力是**店级相对**项
（试卖店 vs 非试卖店）。两者量纲不同：前者改总量，后者改分布。本批只做分布，
总量侧保持一期（售罄损失），开关不动；二期由菜品组另行评估总量影响后再开，
开之前须重跑 §6 用例 B 组（总量对账）。

### 3.4 口碑域信号交接（`CUST.addImpulse` 排队流失信号转交）

- 现行已落实（阶段 1，`sim.js` `_onDayBoundary` 开头）：`flowState.lost / todayArrived > 12%`
  → 查 `custState().pending` 当日同店 `queue` 冲击去重 → `CUST.addImpulse(storeId, null, null, null, 'queue')`。
  **本批不动这段代码**，只改它的输入精度：`f.lost` 与 `f.todayArrived` 改由 `_custTick`
  的逐客流失累计（`queue_full + wait_timeout`），不再由 `_flowStep` 的 `qcap` 溢出累计；
  数值语义（当日流失 / 当日到店）不变，触发线 12%（`CUST_IMPACT_QUEUE_RATE`）与
  目标值信号线 8%（`CUST_QUEUE_RATE`）保持分开。
- `custDayTick` 的信号源优先级（本批新增）：① `sim2.cust.dayStats[endedDay][storeId]`
 （有则用：`lostRate = lost / arrived`、`cookAvg` 仍读配送订单时间线
  `_custCookAvgMin` 现行实现——阶段 3 之前出餐时长仍是 8 分钟均值，无逐单厨师数据，
  不许用逐客 `cookMin` 伪造方差）；② 无日统计时回退现行 `_custLostRate/_custCookAvgMin`。
- 去重铁律：同一店同一日，`queue` 冲击最多一条（`_onDayBoundary` 交接与
  `_custDayStep` 内的 `lostRate > 12%` 扫描是同一信号的两处读数，任一处发了另一处
  必须查 `pending` 去重——现行 `_onDayBoundary` 已有去重，`_custDayStep` 内
  扫描前须补同样的 `pending` 检查，代码组核对 `customers.js:573` 行附近）。
- 卫生 / 出餐慢冲击（`hygiene` / `slowCook`）仍走 `_custDayStep` 现有扫描，
  不由逐客事件触发。

### 3.5 对手承接计数（第一批暂存、第二批移交）

- 第一批：承接计数只存在 `sim2.cust.rivalCaptured[day][brandId][seg]`（7 天滚动，
  与 Tier B 窗口对齐），`CUST2.rivalCaptured(day)` 供界面与测试读；`rivals.js` 不动，
  `rivals.log` 不记承接（防第一批把 rivals 域的日推进与对账卷进来）。
- 第二批（阶段 2 收尾或 v1.10，§7 第二批口径）：新增 `RIVALS.recordCapture(brandId, seg, count, day)`，
  计数移交 `GAME.state.rivals.captured`，`rivalDayTick` 在日结里把承接量写进
  `settleLog` 与品牌动态文案（`rivalSyncBIZ` 回写）；移交时 `sim2.cust.rivalCaptured`
  只保留 7 天滚动副本供 Tier B 对账，不再是唯一来源。移交前界面上的「对手承接」
  数字必须标注来源为顾客侧统计（界面文案仍写游戏世界里的事，见 §5）。
- 若第一批做不完承接计数：允许降级为「只记 `rivalCaptured.total`（不分客层）」，
  但 `cust.choose.rival` 事件本身不可省（守恒式 §2.6 依赖它）；分客层是第二批补，
  不是第一批砍事件。

---

## 4. 与现有基建的依赖核对（阶段 0/1/4 有没有缺口）

> 结论先行：阶段 0/1/4 的基建**够用**，阶段 2 不需要等新基建；但有 6 处缺口
> 是阶段 2 必须自己补的（不是等别人补），另有 2 处是既有实现的小毛病，
> 代码组按 §4.2 处理。

### 4.1 已有、可直接复用的基建

| 基建 | 现状（勘察实证） | 阶段 2 用法 |
|---|---|---|
| 总账 `LEDGER` / `journal`（阶段 0） | `ledger.js`：`post` 整数分、`verify()` 恒等式、滚动 4000 条、`journalDaily`、`openingC` 接管；`SIM._post` 适配 | 顾客结账现金仍走 `settleDay` 的 `rev_store/rent/food` 三行，不新增科目、不新增 `LEDGER.post` 调用点 |
| 事件日志 `EVLOG` / `SIM2`（阶段 0） | Tier A 30 天（`GAME.state.evlog`）、Tier B 运行时缓冲 `SIM2.tierB`（120,000 条 / 7 天）、sidecar `twin_evlog_v1`（`save.js:595` 已落地读写）、`SIM2.nextSeq` 全局序号、每 7 日轻快照（环 5 份）、`SIM2.balanceAt` | `nextSeq` 复用；Tier B 缓冲复用；`recordTierB` 复用；快照不新增顾客字段（轻快照只记资金 / 门店 / 员工锚点，口径不变） |
| 聚合批次（阶段 1） | `SIM._aggGenDay`：每店每小时 1 批（`AGG_HOURS` 14 个）、`_aggDayIndex` 汇总、`aggBatchesFor`；`settleDay` 聚合支路只汇总批次事件 | 不动。聚合店不参与选店、不参与需求生成（需求只覆盖详细店商圈） |
| 事件结算（阶段 1） | `settleDay` 只吃 `store.pay` / `agg.batch`，零事件零营收；`_payAgg/_payEvents`（近 3 天）；`_emitPay` | `_custTick` 结账汇总调 `_emitPay`（按切片汇总，§2.5）；`_payEvents` 保留期 3 天不变（阶段 2 的逐客明细在 Tier B，不靠它） |
| 发薪单据（阶段 1） | `SIM.payroll`、`disbursePayroll`、欠薪路径 | 不动 |
| 财务真实化（阶段 4） | `finreport` 改读快照 / 事件账、顶栏总营收读总账累计（v1.8 已清 ¥1,286 万基数） | 不动。顾客日统计不另进财务报表（`dayStats` 只供口碑与界面） |
| 种子 RNG | `_simRng`（mulberry32）、`SIM.setSeed`、天气流、旗舰店日流 | 顾客流另起一支（§2.4），不混用 |
| 对象池 | `SIM._custPool` / `_custNew` / `_custFree`（旗舰店用） | 推广到 8 店共用；池上限沿用现行（`_poolStats` 计数保留） |
| 七系统域 | `customers/rivals/dishes/delivery/bank/credit/capital/valuation` 懒种子齐全，`save.js` 恢复段 ②b–②k 齐全 | 只读为主（§3 表）；`customers` 写操作只走现有 `CUST.addImpulse` 与日统计交接 |

### 4.2 阶段 2 必须自己补的缺口（6 项）

| # | 缺口 | 补法（本规格定） | 不许 |
|---|---|---|---|
| ① | **无 Tier B 专写通道**：`SIM._ev()` 必写 Tier A（`EVLOG.record`），且双推 `SIM2.tierB` 与 `SIM._tierB` 两份缓冲 | 新增 `SIM._evB()`（§2.5），只经 `EVLOG.recordTierB` 写一份缓冲；`SIM._tierB` 与 `SIM2.tierB` 的双份问题顺手收敛为只留 `SIM2.tierB`（`SIM._tierB` 改为其引用，不另建第三份） | 不许逐客事件走 `SIM._ev()`；不许为 Tier B 再建新缓冲数组 |
| ② | **逐客状态机只有旗舰店一家**：`_flagshipTick` 与 `flagshipId` 绑定，其余 7 店走聚合计数 `_flowStep` | `_flagshipTick` 改名推广为 `_custTick`，8 店共用；`SIM.flagshipId` 只留展示锚点 | 不许复制一份 `_custTick` 再留一份 `_flagshipTick` 跑两套 |
| ③ | **顾客对象无客层 / 渠道 / 耐心字段**：池对象只有 `{id, state, t, delivery, ticket}` | 池对象字面量一次加齐 §2.1 字段（`seg/channel/patienceMin/waitMin/arriveMin/causeSeq/cookMin/dishId/storeId/rivalId`），复用时逐字段重置，不运行时加属性 | 不许在推进循环里给顾客对象动态加新属性（隐藏类抖动，性能门见 §6） |
| ④ | **无商圈分组**：门店只有 `zone` 字符串，无商圈索引、中心、店表 | `cust2Ensure()` 首次推进时建 `sim2.cust.zones`（由 `stores.list` 现算，不另存商圈表进存档主档——`zones` 可由门店表重建，存档恢复后重建，不随档走） | 不许把 `zones` 写成 `GAME.state` 新顶层域；不许手写商圈-门店对照表进代码（门店增减后会过期） |
| ⑤ | **无 `city.signal` 事件**：`citystats` 是展示公式（`cityFlowCurve/cityDayFactor`），`SIM.weatherFactor` 与 `cityWeather` 是两套 RNG，无事件源 | `cust2` 每小时每商圈生成 1 条 `city.signal`（Tier B 快照，§2.5），信号源只读 `SIM` 的 `_dayFactor/weatherFactor` 与 citystats 商圈表，不统一两套天气 RNG | 不许把 `city.signal` 做成需求乘数；不许改 `citystats.js` |
| ⑥ | **无测试夹具**：`createSim2World` 只加载 `ledger.js + sim.js`，不含口碑 / 竞争 / 菜品 / cust2 | `sim2-shadow.js` 加 `createCustWorld(seed)`（§1.2），`sim2-stage2.test.js` 只用它 | 不许在 `sim2-stage1.test.js` 里加 cust2 依赖（阶段 1 用例必须在无 cust2 时仍过） |

### 4.3 既有实现的小毛病（勘察发现，代码组顺手处理，不另立项）

| # | 问题 | 处理 |
|---|---|---|
| A | `sim2Ensure()`（`ledger.js:67`）无条件置 `s2.aggSeeded = true`（注释称「聚合层已就绪」）——该旗语义已被挪用，与 `SIM.aggStores()` 的「已种子且有名单」判定混在一起 | `cust2Ensure()` 不许仿照此写法；`sim2.cust.seeded` 只在 `zones` 与 `rngState` 真建好后置 true。`aggSeeded` 本批不动（`aggStores` 靠 `aggStores.length` 二次判定，未出故障），记为已知小毛病，不修 |
| B | `SIM._ev()` 双推 `SIM2.tierB` 与 `SIM._tierB`（`sim.js:135`），且 `SIM.reset()` 只清 `SIM._tierB` 不清 `SIM2.tierB`——跨 `reset`（测试夹具每次建世界都调）会残留旧 Tier B | 随缺口 ① 收敛为一份缓冲，并在 `SIM.reset()` 里同时清 `SIM2.tierB`（长度置 0，不重新赋值，保证引用方不丢） |

---

## 5. 玩家可见面清单（界面只写游戏世界里的事）

> 落点：**不新增面板**。只深化现有三处：门店详情页、口碑评价页签、城市总览商圈卡；
> 动态（`feedAdd` / `EVENTS`）只在 §5.2 的两类情形发。以下每条都写「玩家看到什么」，
> 不写实现词。界面文案禁令（用户 2026-12-02 长期规则 + `game_ui_copy_audit`）：
> 架构术语（三层架构、GOAP、Utility AI、决策引擎、规则引擎、状态机、LLM、
> 「由员工属性/部门关系/真实业务共同产生」类解释系统怎么实现的文案）、
> 功能清单式副标题（「独立工作台/人员/预算/项目/审批/指标」类）、
> 流程清单式副标题（「申请 — 多级审批 — 预算占用 — 执行/付款」类）、
> 「模型口径」「内部模型」「指挥中心」「工作台皮肤」一律不得进游戏界面；
> 副标题 / 面包屑 / 空态文案逐条看，不只 grep 关键词。
> 本节的「」内文案为示例口径，界面组照此语气写，数字来自 `dayStats` / `cust.daySummary`，
> 不许现编。

### 5.1 门店详情页（每家详细店）

| 位置 | 玩家看到什么 | 数据来源 |
|---|---|---|
| 今日客流卡（现有卡深化） | 今日到店人数 + 四类客人各来了多少（上班族 / 学生 / 家庭客 / 游客，各多少人、占几成）；午市（11–13 点）来了多少、晚市来了多少 | `dayStats.arrivedBySeg`（当日累计，5 分钟切片推进时即更新，不必等日结） |
| 排队卡（现有「店内情况」深化，或并入门店详情的客流卡） | 现在门口排了几桌、大概要等多久；今天因为等太久走了多少人、因为排满了没进来多少人 | `flowState.queue`（实时）+ `dayStats.lostReason`（当日累计）；等候时长 = 排队人数 × 平均点单 / 出餐节奏的展示换算（只展示，不另算） |
| 流失原因行 | 「今天走了的客人里，等太久走的 X 人、排满了没进来的 Y 人、去了附近对手店的 Z 人」（Z 人为商圈级分摊到本店锚点的对手承接，本批按 `rivalCaptured` 的商圈合计展示，不精确到「本店丢给谁」） | `dayStats.lostReason` + `sim2.cust.rivalCaptured`（商圈合计） |
| 评价行 | 今天客人打了多少分（平均分）、最新两条客人原话（仍走 `BIZ.reviews` 每日 0–2 条的现有生成，不逐条展示 1,900 条评价） | `dayStats.reviewSum/reviewN` + `BIZ.reviews` |
| 空态 | 没开业 / 停业整顿的店不展示客流卡，写「这家店今天没开门」；新开店首日客层构成未满时写「开业第一天，客人还在慢慢来」 | 状态字段现成 |

### 5.2 口碑评价页签（现有页签深化，不新增页签）

- 口碑矩阵（已在 CUSTOMER §9）下方加一行「今天谁来了」：四类客人今日到店占比
  （全店合计），与矩阵的四层口碑并排看——玩家能一眼看到「学生来得多但口碑在掉」
  这类对照。
- 投诉流水（已有）不变；排队流失严重（>12%）的店，当日在口碑页签的该店行下
  多一句「今天不少客人等太久走了」，不另弹窗、不另发任务（任务仍走运营诊断
  的现有 `deptTick` 规则）。
- 动态只在两类情形发：① 某店午市排队流失超过 20 人（`feedAdd` 一条，
  「XX 店午市门口排起了长队，不少客人等不及走了」）；② 对手新店开业当日
  （已有 `rivalEvent` 的 `🆚` 事件，不重复发）。其余不发动态，防刷屏。

### 5.3 城市总览商圈卡（现有商圈卡深化）

- 每张商圈卡加一行「今天这个商圈来了多少人、去了谁家」：商圈总到店、本店合计、
  对手店合计（第一批为商圈级合计，不分品牌到店人数——品牌分摊是第二批
  `recordCapture` 落地后才有的数，不许现编）。
- 午市高峰时段（11–13 点）商圈卡上的客流曲线照常用 `cityFlowCurve` 展示，
  不因阶段 2 改形状（总量口径不变）。

### 5.4 不展示的东西（写死）

- 不展示逐客个体（没有「某位客人排了 20 分钟队」这种明细——详细店逐客是真个体，
  但界面只展示聚合；聚合店批次内个体不存在，更不许包装成逐客）。
- 不展示效用、权重、耐心阈值、客层分布参数、需求基数、Tier A/B、seq、原因码
  （`queue_full` / `wait_timeout` 是代码内码，界面写「等太久走了 / 排满了没进来」）。
- 不展示「对手承接」的品牌级精确人数（第一批只有商圈合计；写「去了附近对手店」
  不写「去了粤陈记 X 人」——后者是第二批移交后才有的数）。

---

## 6. 验收映射（按 SIMV2-DESIGN.md §8 阶段 2，逐条对应测试用例）

> 测试文件：`sandbox/tests/unit/sim2-stage2.test.js`（新）+ `cust2-invariants.test.js`（新）。
> 夹具：`createCustWorld(seed)`（§1.2）。午市高峰剧本统一用工作日 11:00–13:00、
> 天河商圈（种子 42，`SIM.tick` 推进，与 §8 剧本注入方式一致：直接跑真实时钟，
> 不另造快进旁路）。
> 统计断言的显著性口径：分布偏移用「两组各跑 5 个种子，偏移方向 5/5 一致且
> 均值差 > 2 倍标准误」判定，不用单一种子的单次差值下结论。

### 6.1 §8 阶段 2 第 1 条：因果链剧本（§6 全环连通）

| 用例 | 断言 |
|---|---|
| A1 午市高峰全链 | 注入工作日 11:00–13:00 天河商圈（`SIM.tick(120)` 从 11:00 起跑）：当日 Tier B 里存在一条完整链——`city.signal` → 同商圈 `cust.demand`（`causeSeq` 指向 signal）→ 至少 1 个 `cust.choose`（`causeSeq` 指向 demand）→ `cust.queue` → `cust.order` → `cust.pay` → `cust.review`，每环 `causeSeq` 指向上一环的 `seq`，无断环；`cust.daySummary`（Tier A）在日界后存在且 `causeSeq` 为当日首个 demand 的 seq |
| A2 需求事件化 | 任一商圈任一日：`Σ cust.demand.total == Σ cust.choose` 的人数（每个需求恰一次选店）；删掉当日 Tier B 的 `cust.demand` 事件后，该商圈当日需求总量无法从别处算出（断言测试内重算函数返回 null / 0——事件先有、数字后有的可证伪判据，仿阶段 1「删公式兜底」用例） |
| A3 结算只吃结账事件 | 详细店任一日：`Σ cust.pay 明细（Tier B 汇总，逐分）== Σ store.pay（_payAgg）== perStore.revC`（逐分）；`LEDGER.verify().ok` 全程为真；`SIM.lastSettle` 形状 `{day, rev, profit, perStore}` 且 `perStore` 含 `revC/profitC` |
| A4 渠道不双算 | 外卖单：`delivSignFromFlow` 恰被调一次（计数桩），`_emitPay` 不含该单；堂食 / 自提单：`_emitPay` 恰含该单，`delivSignFromFlow` 不被调；`SIM.today.orders` 与 `todayPaid` 之和等于两类单之和 |
| A5 外卖进配送状态机 | 外卖单进入 `delivery.js` 订单表（`delivOrdersByStore` 可查），状态机推进后签收；配送净现金日汇总 `dlv.summary` 与 `journalDaily` 的 `rev_dlv` 对账（阶段 1 口径复用） |

### 6.2 §8 阶段 2 第 2 条：排队变长后后续顾客选店分布可观测偏移（统计断言）

| 用例 | 断言 |
|---|---|
| B1 排队惩罚单调性（单元 / 属性） | 固定其他效用项，只加长某店 `queueLen/qcap`（0 → 0.5 → 1.0），该店被选概率单调不升（fast-check 任意排队值组合）；`CUST2_W_QUEUE = 1.8` 时排满店的被选概率比空队时下降 ≥ 40%（种子固定） |
| B2 午市高峰分布偏移（统计） | 对照组：天河商圈某店午市前强制排队为 0；实验组：同一店同一时段开局排队拉满（`qcap`）。两组各跑 5 个种子 × 午市 2 小时：实验组该店在后 1 小时的到店占比均值比对照组低 ≥ 15%，且 5/5 种子方向一致；邻店（同商圈他店）到店占比相应上升（分流可观测，不是凭空消失） |
| B3 对手开业分流（统计） | 对照组：无对手贴身店；实验组：粤陈记在锚点店 0.8 km 处开业（用 `rivalDayTick` 强制流程或直接置种子店为营业中，二选一，测试内写死一种）。5 个种子 × 7 天：实验组锚点店到店均值比对照组低 8%–20%（距离档 0.88 的系数口径对应区间，留统计波动），且 `rivalCaptured` 该品牌合计 > 0；聚合店同店 `expectedTraffic` 系数口径不变（对照：聚合店不受选店影响） |
| B4 价格敏感分层（统计） | 某店 `priceFactor` 1.0 → 0.85（跟降一档）：学生层到店占比上升幅度 > 上班族层（学生价格敏感 1.8 vs 上班族 1.0）；反向涨价 1.0 → 1.1 时学生层下降幅度 > 游客层（游客 0.4）。5 个种子方向一致 |

### 6.3 §8 阶段 2 第 3 条：选店守恒

| 用例 | 断言 |
|---|---|
| C1 商圈日守恒 | 任一商圈任一日：`Σ demand.total == Σ 本店 arrived + Σ rivalCaptured`（逐人，误差 0；`noVisit` 本批恒 0，式中保留该项为 0）。快进 1 天与逐 5 分钟推进同一天结果一致（同一守恒式两侧分别相等） |
| C2 到店守恒 | 任一详细店任一日：`arrived == paid + lost(queue_full + wait_timeout) + 期末在店`（期末在店 = 日界时 `state != 'left'` 的顾客数，跨日继续）；`lost` 按 `lostReason` 分桶之和等于 `flowState.lost` |
| C3 批次守恒（聚合店回归） | 阶段 1 用例原样复跑：聚合店每日恰 14 批、`amountC == orders × 客单价 × 100`（无对手系数时）、`bad ≤ orders`、`lost ≤ ⌈orders×8%⌉` |
| C4 需求总量标定 | 7 天均值：商圈日需求总量与 `Σ custDemandBase × 曲线` 的比值落在 0.97–1.03（小数进位余数所致，不许系统性偏离）；详细店到店总量与旧流水线 `Σ expectedTraffic × 曲线` 的比值只做**记录**（预期低于 1：对手分流所致），不断言相等（§0 裁决 1 的后果） |

### 6.4 确定性、性能、契约回归、存档（§8 阶段 5 与 §9 的阶段 2 相关项）

| 用例 | 断言 |
|---|---|
| D1 同种子重演一致 | 同种子（42）两次独立建世界、同样操作（`tick(1440)×3`）：`SIM2.tierB` 的 `cust.*` 事件序列（`seq/day/min/kind/storeId/causeSeq`）逐条一致；`dayStats` 逐值一致；现金 / 总账逐分一致 |
| D2 快进 ≡ 逐日推进 | 同种子：一次 `tick(43200)`（30 天）vs 30 次 `tick(1440)`：现金、累计营收 / 利润、总账（条数 / 淘汰累计 / 金额）、各店累计到店 / 流失逐分一致（阶段 1 确定性用例的口径，扩到顾客域） |
| D3 性能预算 | 68 店快进 1 天 ≤ 150ms（预热后 3 次中位数，`bench-sim.mjs` 同款世界 + cust2 加载；基线：阶段 1 的 68 店快进 1 天实测 127.3ms，留给阶段 2 的余量约 23ms）；1× 实时 5 分钟步均值 ≤ 1ms；单日 Tier B 事件 ≤ 15,000 条；主存档一年 ≤ 4MB（`cust.daySummary` 每店每天 1 条 Tier A，增量可忽略） |
| D4 契约回归 | `sim2-stage1.test.js` 全过（七系统契约专项 5 项原样过）；`customer-invariants.test.js`、`competition-invariants.test.js`、`dish-invariants.test.js`、`sim2-ledger.test.js` 全过；零 pageerror（冒烟沿用 `test-all.sh`） |
| D5 老存档读入 | v1.8 存档（无 `sim2.cust`）读入：状态逐项一致（门店 / 员工 / 现金 / 审批 / 七系统域），`sim2.cust` 懒种子补齐（`seeded=true`，`dayStats` 为空、**不凭空造历史到店 / 流失**），推进 1 天后 `cust.daySummary` 从读入日起积累；`TWIN_SAVE_FORMAT` 仍为 1 |
| D6 零事件日 | 停业整顿店：需求基数 0、到店 0、结账 0、营收 0（与阶段 1 零事件日用例同口径）；商圈他店不受影响 |
| D7 效用单调性（属性） | fast-check：价格升 → 被选概率不升；排队长 → 不升；口碑升 → 不降；距离远 → 不升；任意候选集下概率和恒为 1 |

### 6.5 口碑 / 菜品咬合用例（§3.1 的验收）

| 用例 | 断言 |
|---|---|
| E1 排队伤口碑（分层） | 某店连续 3 天排队流失率 >12%：次日该店上班族层 `rep` 下降（`queue` 冲击 −3 经宽容垫与时滞摊开），游客层下降幅度小于上班族层（−4 但时滞 2 天 vs 上班族 2 天——断言方向，不比绝对值）；家庭层不受 `queue` 行直接影响（矩阵 `queue` 家庭 −1，经目标值信号 8% 线另计） |
| E2 试卖吸客层 | 某店试卖新菜 3 天：该店学生 / 游客到店占比上升（5 种子方向一致），上班族占比变化小于学生（+0.15 vs +0.40 的效用差）；试卖结束（`trials` 状态变）后加成消失 |
| E3 对手抢客不伤口碑 | 对手贴身开店 7 天：锚点店 `rep` 四层均无「对手开店」直接冲击（`pending` 里无该原因条目）；到店下降只走需求侧（`rivalCaptured > 0` 且 `repFactor` 不变） |
| E4 评价可解释 | 任一 `cust.review` 的星级与该顾客的 `waitMin` 负相关（回归斜率为负，5 种子一致）；评分 ≤2 的顾客当日必有 `waitMin > 10` 或 `priceFactor > 1` 之一（可解释性抽查，不是逐条硬断言） |

---

## 7. 既有基建缺口清单（给主 agent 的汇报口径，见 §9）

> 本节是 §4 的汇报版：阶段 0/1/4 有没有阶段 2 依赖的缺口。答案：**没有阻塞性缺口**，
> 6 处缺口由阶段 2 自己补（§4.2），2 处小毛病顺手处理（§4.3）。以下按「缺口 → 影响 →
> 谁补」列出，代码组开工前逐条确认。

| # | 缺口 | 影响 | 谁补 / 何时 |
|---|---|---|---|
| ① | 无 Tier B 专写通道（`SIM._ev` 必写 Tier A） | 逐客事件走老通道会把主存档撑爆（约 9,500 条/日进 Tier A） | 阶段 2 自己补（`SIM._evB`，§2.5） |
| ② | 逐客状态机只有旗舰店一家 | 其余 7 店无个体，选店无处落 | 阶段 2 自己补（`_flagshipTick` → `_custTick` 推广） |
| ③ | 顾客对象无客层 / 渠道 / 耐心字段 | 选店、流失、分层统计无字段可记 | 阶段 2 自己补（池对象扩字段） |
| ④ | 无商圈分组（只有 `zone` 字符串） | 需求无法按商圈生成 | 阶段 2 自己补（`cust2Ensure` 现算 `zones`） |
| ⑤ | 无 `city.signal` 事件；`SIM.weatherFactor` 与 `cityWeather` 两套 RNG | 需求事件无因果上游可挂 `causeSeq` | 阶段 2 自己补（每小时快照事件）；两套天气 RNG **不统一**（本批只认 `SIM` 那套，统一是阶段 5 / 城市模拟的事） |
| ⑥ | 无顾客域测试夹具（`createSim2World` 不含口碑 / 竞争 / 菜品 / cust2） | 阶段 2 用例无处跑 | 阶段 2 自己补（`createCustWorld`） |
| ⑦ | 性能余量只剩约 23ms（68 店快进 1 天基线 127.3ms，预算 150ms） | 逐客循环、Tier B 写盘、效用重算任一处超支即破预算 | 阶段 2 自己守（§6 D3 门 + §9 坑 ①②）；不是基建缺口，是预算约束 |
| ⑧ | `SIM._tierB` 与 `SIM2.tierB` 双份缓冲 + `SIM.reset()` 只清一份 | 跨 reset 残留旧事件，测试间串数 | 阶段 2 顺手收敛（§4.3-B） |

---

## 8. 明确不在范围

| 不做 | 理由 / 替代 |
|---|---|
| 顾客个体长期记忆（逐人档案、回头客认人、个人偏好积累） | 复购靠 `customers` 域店 × 客层口碑矩阵（CUSTOMER §4），不建逐人档案；`cust2` 的顾客对象离店即回收进池，不留历史 |
| 全城逐客 | 只详细店商圈逐客（8 家 + 新开店）；聚合店 60 家继续每小时 1 批事件（§4.1 分层保真）；外地城市门店不逐客 |
| 阶段 3 员工 Agent（门店岗位个体、厨师因果出餐、店长目标规划） | 制作时长本批恒 8 分钟；厨师只以 `_storeCfg` 的 `capCook` 容量存在，不建个体；`deptTick` 六条规则不事件化 |
| 回放 UI（日内逐事件播放、快照 + 重演界面） | Tier B 事件只留 7 天供测试与对账用；回放 UI 是阶段 5 的事。本批只保证事件可查（`SIM2.tierB` 与 sidecar），不做播放界面 |
| 对手承接计数进 `rivals` 域（`RIVALS.recordCapture`、`rivals.captured`、`settleLog` 承接行、品牌动态文案） | 第一批只上需求事件化 + 详细店选店，承接计数暂存 `sim2.cust.rivalCaptured`（§3.5）；第二批再移交。界面品牌级承接人数本批不展示（§5.4） |
| 分时段曲线二期（CUSTOMER §5.2：四条客层曲线合成替换 `_curvePerMin`） | 本批只做时段客层权重（只改构成、不改总量，§2.2）；曲线形状仍走全店共用 `HOUR_CURVE` |
| 定向营销二期（CUSTOMER §6.1：营销活动选目标客层） | 营销系数仍走全场 `_mktBoostUntil` 的 +8%；定向加成不做 |
| 爆款客流拉动二期（`DISH_PHASE2_TRAFFIC=true`） | 见 §3.3；开关保持 `false` |
| 挖角 / 抢点位二期、三期（COMPETITION §10） | `rivals.js` 第一批不动；`poach/siteWatch` 守卫保持未启用 |
| 新食材自动采购单（DISH §5 二期） | 选题只用现有 10 种食材；目录外食材直接过滤（DISH 定案注记） |
| 存档格式升级、云存档同步 Tier B | `format` 仍为 1；Tier B 不上云（ledger.js 文件头规格已定） |
| `expectedTraffic` 公式、缓存键、`settleDay`、`LEDGER` 科目、`SIM` 时钟语义（0/1/2/4 速、5 分钟步进） | 全部冻结，见 §1.2「禁止」列 |

---

## 9. 定案裁决（与设计稿不一致处，以本规格为准）

| # | 设计稿原文 | 本规格裁决 | 理由 |
|---|---|---|---|
| 1 | SIMV2 §3.2：选店效用 = 距离 + 价格 + 口碑 + 品牌 − 预期排队 + 种子扰动（无数值） | 定为 logit（`TAU=0.30`），各权重见 §2.3 参数表 | 设计稿未给数值；logit 保证概率和为 1 且单调性可测，比线性打分更适合做统计断言 |
| 2 | SIMV2 §3.2：需求生成器读 citystats 商圈数据 | 需求基数只用 `trafficFactor`（已含天气 / 节假日）与 citystats 商圈表（中心 / 流量快照），不另乘城市系数 | 防双算：`trafficFactor` 已含天气 / 季节 / 节假日；citystats 的商圈流量是展示基数，不是需求乘数 |
| 3 | SIMV2 §6：午市高峰链第 6 环「当班厨师接单，制作时长由厨师技能 × 疲劳算出」 | 本批制作时长恒 8 分钟，厨师环只保留容量关口 `capCook`；第 6 环事件记为 `store.kitchen.enqueue`（批次级，不按厨师个体记） | 厨师个体是阶段 3 的范围；本批若伪造厨师技能方差，会与阶段 3 的因果出餐验收打架 |
| 4 | SIMV2 §7 第二批：「阶段 2 的选店效用全量（先上需求事件化 + 详细店选店，对手承接计数后补）」 | 第一批交付 = 需求事件化 + 详细店选店 + 承接计数暂存 `sim2.cust`（分客层）；第二批 = 计数移交 rivals + 品牌级展示 | 任务书口径：承接计数若本批做不完可后补；本规格把「暂存」也定为第一批交付物（事件本身不可省，见 §3.5），只把「移交 rivals」放第二批 |
| 5 | CUSTOMER §5.2 分时段曲线（二期）与 §6.1 定向营销（二期） | 本批不做曲线替换与定向营销，只做时段客层权重（§2.2） | 二期范围不变；时段权重是需求生成必需的最小构成项，不做它午市客层分布无法标定 |
| 6 | DISH §8：菜单系数 `menuF = 1 + 爆款拉动 + 新品新鲜感 − 售罄损失` | 本批 `menuF` 仍为一期值（只有售罄损失），`DISH_PHASE2_TRAFFIC` 保持 `false` | 见 §3.3：总量项与分布项量纲不同，本批只做分布 |

---

## 10. 代码开发组最容易踩的坑（按危险程度排序）

1. **逐客事件走 `SIM._ev()` → 主存档爆炸**。`SIM._ev()` 必调 `EVLOG.record`（Tier A，
   进 `GAME.state.evlog`、进主存档）。一天约 9,500 条逐客事件走它，30 天就是 28 万条，
   主存档一年 ≤4MB 的预算当天破。必须走新的 `SIM._evB()`（Tier B 专写）。自查：
   `grep -n "SIM._ev(" cust2.js` 应为 0（除 `cust.daySummary` 的一处 Tier A 外）。
2. **对手分流算两遍**。`expectedTraffic` 已含竞争系数 `comp`，选店效用又分流一次，
   直接复用 `expectedTraffic` 当需求人数会让对手损失 double。必须用 §2.2 的
   `custDemandBase`（不含竞争 / 价格 / 口碑），口碑与价格只进效用相对项。
   自查：`cust2.js` 里不许出现 `SIM.expectedTraffic(`（除注释与对照测试外）。
3. **到店算两遍**。`_flowAll` 切片里先生成需求、再逐店推进——若忘了给 `_flowStep`
   加 `CUST2` 就绪守卫，详细店会同时跑聚合计数与逐客两套到店，`todayArrived` 翻倍，
   `Σ pay == revC` 仍成立但客流翻倍（对账发现不了，要看 `SIM.today.customers`）。
   自查：就绪后 `SIM.today.customers` 的日增量应 ≈ `Σ demand.total`，不是两倍。
4. **外卖结账双算**。外卖单在 `_flagshipTick` 原实现里走 `delivSignFromFlow`（现金与
   `SIM.today` 只在那里动一次），堂食走 `_emitPay`。`_custTick` 推广时若把外卖也调
   `_emitPay`，一单记两笔营收。自查用例 A4。
5. **口碑 `queue` 冲击双记**。`_onDayBoundary` 交接与 `_custDayStep` 扫描是同一信号
   的两处读数；逐客流失事件再直接调 `CUST.addImpulse` 就是第三处。铁律：日级
   `queue` 冲击一天一店一次，查 `pending` 去重（§3.4）。
6. **`Math.random` 与 `Date.now()` 进模拟**。顾客 RNG 必须走 `custRng`（`_simRng` 派生），
   种子只来自 `SIM.seed + day + zone`；任何 `Math.random` 都会让 D1/D2 确定性用例失败，
   且 `grep Math.random cust2.js` 应为 0（仿 `competition-invariants` 的源码 grep 用例）。
7. **效用里读排队、缓存里藏排队**。排队只活在选店那一刻的实时读数里，不许进
   `expectedTraffic` 缓存键、不许进 `custDemandBase`（日级量）。否则缓存每 5 分钟失效，
   快进 1 天耗时直接破 150ms（余量只剩约 23ms，见 §6 D3）。
8. **池对象运行时加属性**。`_custPool` 复用对象必须在字面量一次建好全部字段
   （§2.1），复用时逐字段重置；在推进循环里 `c.xxx = …` 加新属性会让 8 店对象
   掉进字典模式，快进耗时肉眼可见地涨。
9. **日界时序**。`GAME.on('time')` 的订阅（`custDayTick` 等）跑在 `SIM._onDayBoundary`
   的结算之前（`setDay` 先 emit 再结算，§3.2）。`custDayTick` 读 `dayStats[day-1]`，
   不许读 `SIM.lastSettle`（当时还是旧值）；`dayStats` 滚动清理不许清掉 `day-1`。
10. **自提占座**。自提不占座位、不经过用餐 35 分钟，但占厨师；若把它当堂食推进，
    座位会被自提客占满，堂食排队虚高，B2 用例会误报分布偏移。
11. **存档恢复后 `zones` / `rngState` 为空**。`sim2.cust.zones` 可由门店表重建，
    不随档走——恢复后首次推进必须重建，不许读旧档的 `zones`（旧档没有）。
    `rngState` 必须由 `SIM.seed + day` 派生，不许把运行时 RNG 状态直接存档
    （`_simRng` 的闭包状态不可序列化）。
12. **拼接漏常量块**。`cust2.js` 顶部 `CUST2_*` 常量块必须随文件一起拼进 twin.html，
    只拼函数会在运行时报 `ReferenceError`，而页面其他部分仍能加载、错误不易察觉
    （AGENTS.md 2026-12-02 实测教训）。拼完须在浏览器里实际跑一次午市高峰验证，
    不只跑 Vitest。
13. **把 `DISH_PHASE2_TRAFFIC` 顺手置 `true`**。爆款拉动是总量项，开了它
    `expectedTraffic` 全网同乘，C4 总量标定用例会系统性偏离，且与菜品二期的
    验收打架。开关保持 `false`（§3.3）。
14. **在 `rivals.js` / `dishes.js` / `delivery.js` 里顺手「补」字段**。第一批三文件
    只读（§1.2）；承接计数、试卖加成以外的任何写入都属越界，留给第二批。

---

## 附：勘察索引（代码组核对用，行号为 2026-12-10 勘察时）

- `sim.js:311` `expectedTraffic`（缓存键：店 + 天 + 健康 + 三系数 + `menuVer`）；
  `sim.js:1248` `settleDay`（只吃事件，零事件零营收）；`sim.js:1360` `_flowStep`
  （聚合计数：到店 `acc`、排队 `qcap` 溢出记 `lost`、外卖分流 `m×0.3`、
  结账 `_emitPay`）；`sim.js:1435` `_flagshipTick`（逐客状态机，唯一一家）；
  `sim.js:988` 流失交接（`>12%` → `CUST.addImpulse`）；`sim.js:1005` `_aggGenDay`；
  `sim.js:202` `_aggGenDay`（每小时 1 批，`AGG_HOURS` 14 个）；`sim.js:140` `_sim2()`；
  `sim.js:150` `_emitPay`；`sim.js:120` `_ev`（必写 Tier A + 双推 Tier B）。
- `ledger.js:60` `sim2Ensure`（含 `aggSeeded=true` 挪用，§4.3-A）；`ledger.js:107` `SIM2.nextSeq`；
  `ledger.js:174` `LEDGER.post`；`ledger.js:203` `EVLOG.record`（Tier A）；
  `ledger.js:220` `recordTierB`（Tier B）；`ledger.js:256` `restoreTierB`。
- `store.js:45` `money.journal`；`store.js:51` `evlog`；`store.js:54` `sim2`；
  `store.js:358` `emit('time')`（`setDay` 先 emit 再结算，§3.2 时序来源）。
- `save.js:91` `TWIN_SAVE_FORMAT = 1`；`save.js:477` 恢复段 ②j（`evlog` / `sim2` 整体恢复）；
  `save.js:595` Tier B sidecar（`twin_evlog_v1`）。
- `customer/customers.js:32` 客层；`customers.js:115` `CUST_IMPACT` 矩阵；
  `customers.js:132` `repFactor`；`customers.js:407` `_custCookAvgMin`（读配送订单时间线）；
  `customers.js:423` `_custLostRate`（读 `flowState.lost/todayArrived`）；
  `customers.js:522` `custDayTick`；`customers.js:700` `GAME.on('time')` 订阅。
- `competition/rivals.js:262` `rivalPressureParts`；`rivals.js:298` `rivalPressureFactor`；
  `rivals.js:320` `rivalGetPriceFactor`；`rivals.js:40` 距离档 0.5/1/2 km；
  `rivals.js:48` 促销系数 0.88–0.96；`rivals.js:77` 价格档与弹性表。
- `dish/dishes.js:97` `DISH_PHASE2_TRAFFIC = false`；`dishes.js:823` `dishMenuFactor`；
  `dishes.js:810` `dishTakeFoodDeltaC`；`dishes.js:925` `dishDayTick`。
- `citystats.js:56` 商圈表（天河 12.8 万 / 北京路 11.2 万 / 江南西 6.4 万 /
  白云 5.1 万 / 大学城 4.6 万 / 科学城 3.1 万）；`citystats.js:204` `cityFlowCurve`。
- `tests/unit/sim2-shadow.js` `createSim2World`（只加载 `ledger.js + sim.js`）；
  `bench-baseline.json` 68 店快进 1 天 127.3ms（2026-12-05，共享 1.5 核 VM）。
