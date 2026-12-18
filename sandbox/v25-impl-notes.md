# twin v2.5 · 代码开发组实现笔记（2026-12-11）

> 基线：线上 v2.4。依据：`sandbox/v25-scope.md`（系统组定案稿）+ 总协调员对 §7.2 三项的裁决。
> 本批只改 4 个文件（见 §5），已同步到 `~/workspace/twin-repo/sandbox/` 镜像并 md5 核对。
> 未碰：`twin.html`、`save.js`、`build-twin.mjs`、`store.js`、`capital/*`、`finance/*`、`bank/*`、SIM、手机游戏仓库。

---

## 1. 消防「验收临近」读口实际采用情况（裁决 2）

采用退化方案认可的三处现有字段读口，`crisis.js` 的 `crisisFireAcceptanceNear(day)` 内实现，
7 天内到期即触发（消防权重 ×3）：

| 读口 | 现有字段 | 说明 |
|---|---|---|
| `proj.js` 项目任务 | 任务 `name` 含「验收」（开业筹备与验收 / 验收交付 / 食安许可验收等）+ 任务 `end` 日（绝对游戏日）+ `pr < 100` | 项目 `status` 为「已验收」/「已结项」时跳过 |
| `expand.js` 扩张计划 | 末站「开业准备与验收」；**无单独验收日字段**，验收日 = `createdDay + 累计 effDays`（各站 `effDays` 之和推算） | 计划 `status === 'active'` 且该站未完成时才读 |
| `kitchen.js` 在建厨房 | `buildEndDay`（投产即验收完成） | `state === '建设中'` 且 7 天内到期 |

三处皆无可读验收日时退化为纯基线 + 食安 3 级后联动（`fire ×2`），**没有为消防另造项目状态**。
另：食安 3 级后联动（市监/消防共用）用 `crisisFoodL3Recent(day)`：任一食安案 `maxLevel ≥ 3`
且升 3 级之日（`c.l3Day`，`crisisEscalate` 内新增记录）或结案日在 30 天内。

## 2. 批次台账写入落点字段

### 2.1 PROC 写入（配送结算点）

落点：`kitchen.js` `kitchenAdvanceOneDay` §3（趟次成本日结同一循环），
`kitchenRecordBatches(st, k, day, coveredStores, totalDemand)`：

- 触发条件：当日该厨房有配送（`totalDemand > 0` 且有覆盖店）；无配送不生成。
- SKU 范围：当日菜单上的半成品（配方 `pre` 段命中 `st.semis` 的 `dishLinks`）；读不到菜单时用全部 SKU。
- 数量：`perSku = totalDemand / SKU 数`（均分，至少 1 份）；`deliveries` 按各店当日需求占比分。
- 字段：`{ id: 'PROC-YYYYMMDD-<kitchenId>-<seq>', kind: 'PROC', lots: [LOT id...], sku, qty, leftQty,
  day, expiresDay: day + shelfDays, status: '正常', deliveries: [{ storeId, qty, day }] }`。
  `kind` 字段为台账内 LOT/PROC 区分用（稿字段表无此列，属实现内部分类，不另造批次概念）。

### 2.2 LOT 扣减与补记

- 领用：按 `perSku / yieldRate` 折算毛料量，从在库 LOT（`status '正常'`、`leftQty > 0`）按到货日先进先出扣减；
  扣完的 LOT 置 `status '用完'`。
- **补记（落点说明）**：采购流入是二期才有的流程，本批没有 LOT 入库点；为使
  「LOT 量 = 已加工量 + 在库量 + 报废量」对得上，领用短缺时按短缺量补记一笔 LOT
  （`qty = 短缺量`，`qa '合格'`，`expiresDay = day + 30`，`supplier '中央厨房采购'`，
  生成即扣完、`status '用完'`），不追溯历史、不编供应商流水。
- 编号：`LOT-YYYYMMDD-<供应商码>-<seq>`，供应商码：`中央厨房采购→央厨01`、`门店直采→直采01`、`顺德食材供应→顺德01`。

### 2.3 门店直采简易 LOT

`kitchenEnsureDirectLot(storeId, day)`（`GAME.mut.kitchen.ensureDirectLot`）：
无厨房覆盖的店按「门店 + 到货日」生成简易 LOT 入同一台账（`ingredient '五花肉（冷鲜）'`、
`qty/leftQty 50`、`qa '待检'`、`expiresDay day + 7`、`storeId` 锚店）。
**现状核对**：代码库里没有可读的门店自采结算点，故按规格 §2.3② 的退化口径执行——
只懒补记（该店已有在库简易 LOT 时不再补），不在日推进里自动调用；危机侧批次分支
以 `kitchenBadBatch()` 的台账批次为触发源，不依赖此 helper 造批次。

### 2.4 读口与写口

| 口径 | 位置 | 契约 |
|---|---|---|
| `GAME.sel.kitchenBatchTrace(batchId)` | `kitchen.js` | `{ lots, procs, stores: [{storeId, qty}], dishes, dishIds }`；菜品映射读 dishes 菜单配方 `pre` 段，缺失回退半成品目录 `dishLinks`，再缺失圈定到门店级、菜品栏写「该批半成品涉及菜品」；直采 LOT 未加工时锚店即涉事店 |
| `GAME.sel.kitchenExpiredCount(storeId)` | 同上 | 状态正常、保质期至在 2 天内（含已过期）的 LOT（锚店）或 PROC（配送到该店）各计 1；接通 `crisisKitchenExpired` 的食安 ×3 倍率 |
| `GAME.sel.kitchenBadBatch()` | 同上 | `qa '不合格'` 且 `status '正常'` 且 `leftQty > 0`；已封存的不再重复触发 |
| `GAME.mut.kitchen.sealBatch / unsealBatch / destroyBatch` | 同上 | 封存即停配停用，相关菜品写 dishes 域 `_soldout/_soldoutCause`（`cause: '批次封存'`）并在 `st.sealedDishes` 留痕；解封/销毁只认 `opts.by === 'qa'`，供应链调返回失败 |
| `GAME.mut.kitchen.recallBatch(batchId)` | 同上 | 召回范围 = 涉事 LOT 本身 + 含该 LOT 的全部 PROC 的 `leftQty`（尚未用完部分）；报废批值 = `leftQty × 单价`（LOT 按原料当日行情价，PROC 按半成品到店价，读不到价为 0 不编价）；损失 = 批值 + 批值 × 0.08，走 `money` 总账；台账记 `st.recalls` 流水 + ledger `召回` 行；涉事批次 `leftQty` 清零、`status '销毁'`；已售出部分不计入报废批值，只进涉事门店清单 |
| `GAME.mut.kitchen.setBatchQa(batchId, qa)` | 同上 | 见 §4-e（规格清单外最小新增） |

状态守卫：`kitchenState()` 补 `recalls: []`、`sealedDishes: {}`（老档补空，不造历史）；
台账上限 `batchCap: 500`，超限丢最旧 `status '用完'` 批次，封存/正常批次永不滚动掉。

### 2.5 封存菜品标记的日间保持

`dishes` 域每日重算限量会覆盖 `_soldout`，故 `kitchenAdvanceOneDay` 末调用
`kitchenReapplySealedDishes(st)` 按 `sealedDishes` 留痕重贴（解封/销毁时清除）。
**待集成验证**：重贴是否生效取决于 `kitchenDayTick` 与 dishes 日推进的订阅顺序
（以 `twin.html` 实际加载顺序为准），拼版后浏览器实测时请核对「封存后次日相关菜品
仍停售」。

## 3. 监管类实现要点

- `kind='监管'`，`sub ∈ 市监突击检查 / 消防检查 / 环保油烟 / 职业打假`；
  `CRISIS_XRISK_CAT['监管']='法律'`，`CRISIS_DEPT['监管']='法务合规中心'`。
- 权重（`crisisSignalWeights` 新增 `'监管'` 一路，四 sub 各算各的，kind 权重取最大者；
  苗头 sub 由 `crisisPickRegSub` 按最高权重定，并列时顺序 市监 > 消防 > 环保 > 打假）：
  市监 = 基线 0.01 ×（公示中食安记录 ×3）×（食安 3 级后 30 天 ×3）×（纳税 D 级 ×2）×（health<65 ×2）；
  消防 = 基线 ×（验收临近 ×3）×（食安 3 级后 30 天 ×2）；
  环保/打假 = 7 天内未处理投诉攒够 3 起时权重打开为 1（必亮），未攒够为 0。
  打假追加：一年内私了 ≥3 次 ×2（见 §4-b）。
- 信号存续（`crisisSignalAlive` 监管分支）：只看该 sub 的触发源是否还在
  （环保/打假看投诉是否仍 ≥ 阈值；市监看公示/纳税信号；消防看验收临近或联动），
  基线 0.01 不算信号（见 §4-h）。
- 达标线（`crisisComboMet` 监管分支）：L2 =（声明或律师函或私了或应诉）且监管沟通
  （私了成功即视为 L2 达标，见 §4-a）；L3 = 声明且调查且监管沟通；
  L4 = 监管沟通且整改且（涉诉时应诉/和解）。质量线沿用 `qualityLine`。
- 处置：`fakeSettle` / `fakeLitigate` 已启用（去「二期启用」标注）；
  律师函对打假 50% 种子概率撤索赔（`fakeLetterDropRate: 0.5`，按 case id 定）；
  应诉设 `litigateUntil = day + 7`，等待期内案件不升级（窗口顺延到 `litigateUntil`），
  期满按 `fakeLitigateWinRate: 0.5` 种子判定胜负（`crisisLitigateSettle`）。
- 罚款（`crisisFineAmount`）：市监 ¥2–10 万、消防/环保 ¥0.5–3 万（`fineRangeReg`），
  打假走索赔定额 ¥1–3 万/轮（`fakeClaimRange`），种子定额 `crisisSeedRand(0, 'fine|' + id)`。
- 落账（`crisisFileCreditRecord` 改调 `addPublic`，见 §4-d）：kind 按
  `CRISIS_CREDIT_KIND`（食安处罚→**食品安全处罚**）+ `CRISIS_CREDIT_KIND_REG`
  （市监→食品安全处罚、消防→消防/安全处罚、环保→环保处罚、打假→广告处罚，其余→经营异常）；
  公示等级查 `CRISIS_PARAMS.creditPublicLevel`（食安类严重 180 天，其余一般 90 天）；
  现有三类一并切换；老档 ledger 已有条目不追溯。

## 4. 与规格不一致 / 需要总协调员知悉的点

a. **打假私了 L2 达标**：规格 §1.7 公式写 `(statement||lawyerLetter||fakeSettle||fakeLitigate) && regulatorComm`，
   但同节补充句写「`fakeSettle` 私了成功即视为 L2 达标」，且验收 R2 写「点私了 → 案件止升结案」
   （未提监管沟通）。执行时取补充句/R2 为准：`fakeSettled` 时 `crisisComboMet` 与
   `crisisQualityMet`（私了 quality 15 < L2 线 30）均直接通过，单动作即止升结案。
   律师函撤索赔与应诉仍按公式走（需另做监管沟通才达标）。
b. **打假权重 ×2 无额外可观测效果**：环保/打假阈值权重已为 1（必亮），×2 后钳制仍为 1；
   实现按字面乘了（`crisisSignalWeights` 内 `Math.min(1, fake * 2)`），但一旦阈值攒够，
   该倍率不改变任何判定结果。属规格参数与阈值口径叠加后的自然结果，非实现遗漏。
c. **批次污染亮苗头概率**：规格未给定概率值（只写「按日 + 批次 id 种子判定」）。
   实现为确定性触发（`kitchenBadBatch()` 非空且无同 `sourceRef` 进行中案/未消解苗头/
   30 天内已结案同批次案，即亮苗头）；种子判定只用于去重与确定性，不另掷概率。
d. **信用 ledger 的 `ref` 指向变化**：改调 `addPublic` 后，ledger 条目的 `ref` 改指公共记录 id
   （`CP…`，`creditAddPublic` 原有设计，税务处罚调用方同款），不再是 case id；
   case 上 `creditRef` 存 `CP…` id 可追溯。旧 v23 测试按 `ref === case id` 过滤会查不到，
   需测试组按新口径更新（见 §6）。
e. **`kitchenSetBatchQa` 不在 §8 清单内**：规格 §2.4 要求第三方检测未检出时「该批次 `qa` 结论回写
   『合格』」，须有写口，故新增 `GAME.mut.kitchen.setBatchQa`（最小新增，仅改 `qa` 字段，
   解封仍由 qa 点，不自动解）。
f. **批次污染 L2 质量线**：仅封存（quality 25）不满足 L2 线 30，须再做声明等才止升；
   规格 §2.5 只论证了 L3 线（封存 25 + 召回 30 + 声明 30 已够），未对 L2 单封存表态，
   故按字面执行，未加特判（与私了不同，私了有明确「即视为达标」句）。
g. **检出隐瞒升 4 级受闸门约束**：用 `crisisEscalate` 循环升到 4 级，受保护期/重大频率闸门约束；
   闸门拦住时顺延一日再判（与现有闸门顺延同机制），`concealEscalated` 保证只触发一次。
h. **信号存续口径收紧**：规格 §1.2 字面「信号存续 = 当日现算监管权重 >0」，但基线恒为 0.01，
   按字面苗头永不自消；执行时按同节括号内「触发源仍在」为准（见 §3）。
i. **应诉胜诉后直接结案**：规格未明说胜诉后是否立即结案；按「索赔免除」+ R3
   （免索赔、`creditPublicActive` 无新增）执行，胜诉即 `crisisClose`（结案时 `fakeCleared`
   守卫跳过罚款与落账，不重复扣款）。
j. **消防验收 expand 读口是推算值**：`expand.js` 无单独验收日字段，验收日按累计 `effDays` 推算
   （见 §1），与 proj 任务 `end` 字段的精确度不同，已在读口中注明。
k. **PROC `leftQty` 即尚未用完部分**：消耗只记到配送到店量一级（规格 §2.3④），已售出量不逐单追踪；
   召回报废批值只计 `leftQty`，已售出部分只进涉事门店清单（`kitchenBatchTrace().stores`）。

## 5. 改动文件（行数级摘要）

| 文件 | 改前 → 改后 | 内容 |
|---|---|---|
| `sandbox/crisis/crisis.js` | 1562 → 1997（+435） | §3.2 新增参数行（`baseWeight['监管']`、reg*、fake*、`fineRangeReg`、`fakeClaimRange`、`creditPublicLevel`、`impulse['监管']`、`findings['监管']`）；`CRISIS_KINDS_ALL` + `'监管'`；`CRISIS_XRISK_CAT`/`CRISIS_DEPT` 监管映射；`CRISIS_CREDIT_KIND` 改名 + `CRISIS_CREDIT_KIND_REG` 四 sub 映射 + `crisisCreditKindFor`；`CRISIS_ACTIONS` 启用 `fakeSettle`/`fakeLitigate`、新增 `batchSeal`/`batchRecall`；`crisisSignalWeights` 监管一路 + 读口助手（公示/纳税/食安 3 级联动/消防验收临近/`crisisPickRegSub`）；`crisisSignalAlive` 监管分支；`crisisDayStep` 监管苗头分支 + 批次污染触发分支 + 应诉等待期/检出隐瞒规则；`crisisComboMet` 监管分支 + 批次污染 sub 分支；`crisisQualityMet` 私了特判；`crisisFineAmount` 读 `fineRangeReg`/`fakeClaimRange`；`crisisFileCreditRecord` 改调 `addPublic` 并查 `creditPublicLevel`；`crisisMissingActs` 监管/批次缺口文案；`crisisAct` 打假/批次结算（私了/应诉/律师函撤索赔/封存/召回/检测回写）+ 苗头期封存；`crisisActAvailable` 动作适用范围；`crisisLitigateSettle`；case 标记位 `batchSealed`/`recallDone`/`litigateUntil` 等 + 老档缺省补齐；`counters.fakeSettleDays` |
| `sandbox/kitchen/kitchen.js` | 804 → 1186（+382） | `KITCHEN_PARAMS` + `batchRecallReverseRate: 0.08`、`batchCap: 500`；`kitchenState` + `recalls`/`sealedDishes`；批次段（`kitchenBatchTrace`/`kitchenExpiredCount`/`kitchenBadBatch`/`kitchenBatchUnitPrice`/`kitchenSealBatch`/`kitchenUnsealBatch`/`kitchenDestroyBatch`/`kitchenSetBatchQa`/`kitchenRecallBatch`/`kitchenEnsureDirectLot`/`kitchenRecordBatches` + 封存菜品标记/重贴）；日推进 §3 挂写入点 + 日末重贴封存标记；`kitchenInstall` 注册三读口 + 六写口 |
| `sandbox/credit/credit.js` | 990 → 1011（+21） | `creditInstall()` 注册 `addPublic`；`creditAddPublic` 内调 `creditRecord` 返回的 `_noTier`/`_neverTier`/`_tierFrom` 透传到 public 记录（裁决 1-b）；新增 `creditPublicCounts`，`creditComputeTier` 的 `pubActive` 计数过滤（`creditPublicActive` 公示可见性不过滤） |
| `sandbox/customer/customers.js` | 782 → 806（+24） | 参数 `CUST_SMOKE_HEALTH_LINE`/`CUST_SMOKE_DAILY_CHANCE`/`CUST_AD_CLAIM_DAILY_CHANCE`；`_custDayStep` 内补两类投诉产生条件（居民区门店 health<65 时油烟/噪音投诉；新菜宣传期内宣传不符投诉），每店每日每类至多 1 条，种子判定 |

镜像同步（`~/workspace/twin-repo/sandbox/`，cp 后 md5 核对，全对）：
- `crisis/crisis.js` `6c46bcffc282bb4cdc9423cae8fb2a52`
- `kitchen/kitchen.js` `c08699d78eec0d2841a6601ca2fcbcef`
- `credit/credit.js` `eb9503e4add14bf08ecd66a7d687316c`
- `customer/customers.js` `e75ced384af1af33ad2c8afae91294d7`

## 6. 测试结果

- `node --check` 四文件全部通过。
- 开发组临时验证（`tests/unit/v25-dev-verify.test.js`，16 项，跑完已删）**16/16 通过**，覆盖：
  监管权重（公示→0.03/基线 0.01）、落账双写 + 梯度（首条 1 档、第二条 2 档、公示期 180 天）、
  裁决 1-b（宽限内 public 记录 `_neverTier`、宽限期满后梯度仍 0、公示仍可见）、
  市监案 L2/L3/L4 全链（罚款区间、落账 kind/等级/公示期）、打假私了（扣 ¥2 万、止升、
  信用不落账、counters 记 1 次、log「被打假成功」）、打假应诉（7 天内不升级、期满按种子胜负结算，
  胜免索赔无公示、败扣索赔 + 落账广告处罚/一般）、律师函撤索赔（种子决定）、
  批次剧本（预置不合格 LOT → 苗头 → 成案 → 检测 → 封存 → 召回，trace 门店 {S1,S2}、
  菜品映射、封存菜品 `cause:'批次封存'`、供应链解封失败/qa 解封成功、召回损失 = 批值 × 1.08、
  召回流水）、检出/未检出双分支（强制）、检出隐瞒次日升 4 级、消防/环保罚款量级、
  厨房写入点（投产厨房配送日生成 PROC + LOT FIFO）、监管 L3 达标线、两类投诉产生条件。
- 既有相关套件（10 个文件，211 项）：**205 通过，6 失败**，其中：
  - 2 项为规格明确改掉的旧断言，**需测试组更新测试**（非代码问题）：
    1. `tests/unit/credit-invariants.test.js:196`「`mut.credit` 只有 record/applyRepair/applyTaxReeval/noteInquiry」——
       规格 §1.5/§8 要求新增 `addPublic`，期望键表须加 `'addPublic'`。
    2. `tests/unit/v23-crisis-phase2.test.js:118`「4 级结案落账」——期望 `kind '食安处罚'`/`level '不良'`/
       ledger 按 `ref === case id` 过滤；规格 §1.5 定案 kind 为 `食品安全处罚`、等级 `严重`，
       且改调 `addPublic` 后 ledger `ref` 改指公共记录 id（见 §4-d），应按 `c.creditRef` 查 public 记录。
  - 4 项在 `tests/unit/save.test.js`（常量与键名 / boot 无档 / 自动保存 / 手动保存）：
    该文件只加载 `sim.js`/`twinsave.js`/`save.js`，**不加载本批改的任何文件**，与本批无关；
    失败源于准备组已改的 `save.js` v2.5 字串（旧断言写死 `v1.8`，另自动保存一条 `savedDay` 214 vs 215
    同样在隔离运行下复现），属 save.js 入 BLOCKS 的测试更新范畴，不在本组 scope 内。
  - 其余通过：`v15-crisis`、`v22-crisis-entry`、`v15-kitchen`、`customer-invariants`、
    `dish-invariants`、`cust2-invariants`、`stage3-regression`。
- 全量 Vitest 未跑（测试组的事）。

## 7. 待总协调员 / 测试组 / 集成组确认

1. §4-a（私了单动作即 L2 达标）与 §4-b（打假权重 ×2 无额外效果）两处，请总协调员确认执行口径无误。
2. §6 的 2 + 4 项旧测试更新，请测试组按规格更新（v23 落账断言建议改查 `c.creditRef` 对应的 public 记录）。
3. §2.5 封存菜品次日重贴，请集成组在拼版后浏览器实测核对。
4. `save.test.js` 4 项失败不在本组 scope，请总协调员转准备组/测试组处理。
