# twin v2.1 验收测试计划（SIM V2 阶段 5）

> 测试组交付物。版本：2026-12-11（第三版：按实际落地的 50 用例骨架重写）。
> 线上基线 v2.0（commit `3e6d38e`，线上 `twin.html` md5
> `66ca900e6666e059d70b83666ecbb1a1`）。
> 依据：`SIMV2-DESIGN.md` §8 阶段 5 验收、§9 自动化测试方案；
> 实施规格 `SIMV2-STAGE5-SPEC.md`（2026-12-11 系统组，816 行，含 §7 验收映射、
> §8 不做清单、§9 定案裁决、§10 坑——第二版计划所记“规格稿止于 §6.5、§7–§10
> 缺失”已过时，系统组后续补齐了 §7–§10，本计划按完整规格写）。
>
> 铁律：不碰封存手游仓库 `canyin-zhiying-diguo`（V23）；不改 `twin.html`
>（拼版产物）；不改生产代码——只写测试与计划文档。本次新增一个例外情形的
> 记录：阶段 5 整切的副作用导致 5 个既有测试文件失败，修复只动测试夹具
>（各文件建世界处按 SPEC §7.1 S4 同款置位 `SIM_V1_FALLBACK = true`），
> 未动任何生产代码（见 §5.5）。
>
> **过程记录**：本计划初版按设计稿写于规格稿之前；骨架按规格稿重写；
> 第二版描述的是测试组自写的 40 用例骨架（S5-A…S5-I 编号）；写第二版期间
> 另一路测试工作合并进了同一文件，磁盘上的现文件为 50 用例骨架
>（S1/T/R/E/M 编号，见 §3）。第三版按实际文件重写，旧版编号（A1/A2/B5c/
> C1/D1/D2/F1/F2/G2/G4/H2/I1–I3）只在 §3.11 对照表里保留映射，不再作为
> 现行用例号。

## 1. 范围：v2.1 做什么（SPEC §0、§8）

五件事：① 阶段 5 整切（影子双跑 A/B 对账通过后，V1 固定规则生产路径退役，
只留显式回退开关 `SIM_V1_FALLBACK`，默认关）；② 回放 UI（只读翻看过去
30 天按日 / 7 天逐事件）；③ 升级触发线调校（单值 1.0 → 分目标
`EMP3_ESCALATE_U = {keepCook: 0.50, cutLost: 0.50, clearBacklog: 0.50}`，
连续 2 小时、24 小时冷却不动）；④ `SIM.reset()` 洗当日统计修复（顾客侧，
员工侧 v2.0 已修）；⑤ 进店视察显示值口径统一（结算真相是顾客日统计，
视察改读 `CUST2UI.storeToday`，`f.todayPaid` 语义不动）。

不在本批验收里（SPEC §8「不做」）：城市总览 / 区县条切城后仍广州专属、
成都公交覆盖薄、城市信号两套天气 RNG 统一、顾客长期记忆、聚合店逐客、
关键人物 AI、存档格式升级、Tier B 上云、扩展轻快照内容、改 `f.todayPaid` /
`f.todayRev` 累加语义、生产双引擎、新增面板 / 页签。

## 2. 覆盖复核：现有文件的已有 / 缺失

复核对象（任务书指定）：`tests/unit/sim2-shadow.test.js`、
`tests/unit/sim2-shadow.js`、`tests/unit/sim2-stage3.test.js`、
`tests/unit/cust2-invariants.test.js`、`tests/unit/emp3-invariants.test.js`。
另附 `sim2-stage2.test.js`、`sim-perf.test.js`（阶段 5 验收复用其口径）。

### 2.1 已有覆盖（阶段 5 可直接复用，不重写）

| 文件 | 规模 | 已覆盖的阶段 5 验收项 |
|---|---|---|
| `sim2-shadow.test.js`（2 用例）+ `sim2-shadow.js`（夹具，330 行） | 2 用例 | **V2 内侧对账**：同种子 5 天 / 3 天逐日「事件汇总 == lastSettle == 总账」逐分一致（详细店 `store.pay`、聚合店 14 批次、`journalDaily` 落账日 D+1、外卖现金链、LEDGER 恒等式、`balanceAt == 现金`）。**夹具**：`createSim2World` / `createCustWorld` / `createEmp3World`、就绪门控。本批新增：`shadowAB`、`createReplayWorld`、`replayReady`、`v20BaselineAvailable`、`v20Read`（A 侧三引擎文件取 twin-repo 提交 `3e6d38e` 的 `git show` 文本，其余走磁盘）。 |
| `sim2-stage3.test.js`（31 用例，832 行） | 31 用例 | F（出餐因果）/ P（店长与区域经理，含 P4a 升级冷却、P4b 升级消费）/ D（deptTick 迁移）/ T（不变量与存档，T3 性能、T4 契约常量、T5 存档 format 1、T8 影子对账）/ E（跨系统契约）。**P4 是触发线调校的直接前件**；P4 的阈值字面已随 `emp3.js` 改动同批改为 0.50（SPEC §4.4：`cutLost` 连续 2 小时 ≥1.0 → ≥0.50，注入 `lostRate` 改为 5%，另加 6%/4% 边界组）。 |
| `cust2-invariants.test.js`（19 用例，243 行） | 19 用例 | 效用单调性（fast-check）、耐心 / 渠道 / 评价、源码自查、菜品二期开关。**契约回归的口碑侧**（SPEC §2.5 契约 2 的一部分）。 |
| `emp3-invariants.test.js`（22 用例，361 行） | 22 用例 | 源码自查（常量 / 禁令 / 事件分级 / 不碰钱）、疲劳–出餐单调性、派单守恒与轮休阈值、效用单调性与确定性。**契约回归的员工侧**。 |
| `sim2-stage2.test.js`（31 用例，840 行） | 31 用例 | A–E 组（因果链、排队分流、选店守恒、确定性/性能/契约/存档、口碑菜品咬合）。**回放 R5 的午市高峰链与 A1 同款**（SPEC §3.3）。 |
| `sim-perf.test.js`（10 用例，300 行） | 10 用例 | 精简世界 68 店 ≤150ms / 200 店 ≤550ms（预热后 5 次中位数 + 重测去抖）、发薪 burst、顾客 Agent 确定性。**T3-F1/F2 的口径来源**，但注意：它的 150ms 是按精简世界标定的（见 §5.2）；该文件预算测试在当前 VM 上 v2.0 代码亦超标（见 §5.5）。 |

### 2.2 阶段 5 新增验收项的覆盖状态（骨架 `sim2-stage5.test.js`，50 用例）

| 验收项 | 依据 | 骨架位置 | 状态（2026-12-11 run6，见 §8） |
|---|---|---|---|
| 影子双跑 A/B（v2.0 基线 vs v2.1，3 种子 × 7 天，差异 <0.5% + 逐项解释） | SPEC §2.2/§7.1 | S1 | **通过**：21 点最大差 0.0734%，10 个非零点已逐项归属 ① 升级阈值改动（§3.2） |
| V2 内部一致性（B 组自身 7 天） | SPEC §7.1 | S2、S2b | **通过** |
| 互斥守卫（就绪 + 开关同开只走 V2 并计数，到店不双算） | SPEC §2.1/§7.1 | S3 | **通过**（口径修正：SPEC 字面「≈ Σ demand.total」不成立——需求含对手抢走部分，实测 `Σ demand.total` 2478 → 到店 417；断言改为 `today.customers == Σ arrived`） |
| 回退开关默认关、reset 不清开关、无 cust2 夹具置位 | SPEC §2.1/§7.1 | S4 | **通过** |
| R4–R7 已退役核对、A3、A4、互斥自查 | SPEC §2.1/§2.5 | C0、C2–C5 | **通过**（C3 排障：夹具世界只有 1 家详细店，零事件日须置 `total=1`；置 8 仍有 7 家聚合店产出批次营收） |
| 回放底层（快照环、Tier A 30 天滚动、总账 4000 条滚动、Tier B sidecar 往返） | SPEC §3 | B1–B4 | **通过**（B2 排障：`EVLOG.record()` 每次都按当前日 prune，记旧日条目须先把时钟拨回） |
| 旧档迁移 v2.0 → v2.1（逐域一致、日汇总不重不漏、回退、备份键） | SPEC §2.4/§7.2 | M1–M3 | **通过**（M1–M3 用生成类 v2.0 存档：跑 1 天、删 `cutover`、剥 `paidByChannel`，无 fixtures 依赖；M1 排障：boot 前须把 payload 写进 localStorage 的 `twin_save_v1` 键） |
| 契约回归（七系统清单 + 满栈就绪） | SPEC §2.5/§7.3 | T1a、T1b | **通过**（清单：竞争 45 / 菜品 44 / 口碑 35 / 银行 40 / 信用 39 / 资本 33 / 估值 64 个用例） |
| 确定性、快进 ≡ 逐日推进 | SPEC §7.3 | T2、T4 | **通过** |
| 性能预算（bench 口径）+ 存档体积平台期 | SPEC §7.3 | T3-F1、T3-F2、T3-TierB、T3-F3 | **通过**（bench 世界；满栈只作 T3-info 信息性输出，见 §5.2） |
| 回放 UI（午市链、日视图现金、只读、关闭不写、窗口降级、文案禁令） | SPEC §3/§7.4 | R5、R6、R7、R8、R9、R10 | R5/R7/R8/R9/R10 **通过**；R6 旧日段已按规格重写（见 §3.7）；R6b/R7b **失败（真问题，§5.4）** |
| 视察口径统一 + 回退路径 | SPEC §6/§7.6 | R11a–e、R12 | **通过**（根因已实证：同日 3 店合计 `Σ paidBySeg` 414 vs `f.todayPaid` 285，差 129 单 = 31.2% 外卖占比；`ds.revC == SIM.paySumC` 逐分） |
| 触发线新阈值（分布回归、边界两侧、不刷屏） | SPEC §4/§7.5 | G1、E1/E2、E3、E4、G3 | **通过**（分布回归：阈值 0.50 模拟升级 30 次，验收带 20–45；阈值 1.00 为 0 次；`keepCook` 日 max 0.624 / p50 0.517） |
| `reset` 保留当日统计 R1–R4 | SPEC §5/§7.6 | H1、R1–R4 | **通过**（R3/R4 须用全栈存档世界 `createFullSaveWorld`；`createSaveWorld` 只有 sim2、没有 cust2） |

## 3. 验收矩阵（骨架文件 `tests/unit/sim2-stage5.test.js`，共 50 用例）

门控约定：尚无实现的功能用 `describe.skipIf` 门控，不写假通过；
常跑用例全部是真断言。门控探测方式：文件存在性 + 源码特征串
（与 stage2/stage3 的 `CUST2_AVAILABLE` / `emp3Available` 同款做法）。
2026-12-11 代码组已落地阶段 5 实现，全部 50 用例常跑，无跳过。

### 3.1 S1–S4 · 整切与影子对账（5 用例，通过）

| 用例 | 断言 | 备注 |
|---|---|---|
| S1 | 种子 42/7/123 × 7 天，逐日营收/现金差异 <0.5%，非零差异逐项归属 ① | `shadowAB(7, [42, 7, 123])`；21 点先收齐再断言（循环里逐点 expect 会在首个失败处截断差异表）；不得断言 A 侧升级全 0——旧阈值 1.0 偶发可触发（7 号 A 在 216 日 2 次、123 号 A 在 216 日 1 次） |
| S2 | 种子 42 跑 7 天，逐日对账全过（事件汇总 == lastSettle == 总账） | `shadowRun(g, 7)`，复用 `sim2-shadow.js` 口径 |
| S2b | 逐日 `balanceAt(当日) == 现金`（分）、`journalDaily` 每天齐全、`LEDGER.verify` 全程成立 | 口径：日结落账日在 D+1；`balanceAt(D)` 是 Σ day≤D 的 journal，逐日可比的是 `balanceAt(当前日) == 当前现金` |
| S3 | 就绪世界置开关 true 跑 1 天，到店不双算、冲突计数 > 0、聚合分支不增加到店 | 见 §2.2 口径修正（demand 含对手抢走部分） |
| S4 | 新建世界开关为 false；reset 不清开关；`createSim2World`（无 cust2）夹具置位为 true | 模块级开关，reset 不清 |

### 3.2 S5-C · 互斥与已退役项（5 用例，通过）

| 用例 | 断言 | 备注 |
|---|---|---|
| C0 | 就绪世界无双算——同日 `SIM.today.customers == Σ 顾客日统计 arrived` | 须同日测量：跨日界会清零，见 `sameDayRun` |
| C2 | 开关默认关；就绪世界置 true 只记冲突计数、强制走 V2，结算与关时逐分相同；reset 不清开关 | 与 S4 同款守卫，另一角度 |
| C3 | R4–R7 已退役核对：零事件日营收为 0、库存扣减是事件版、`addCash` 走总账 | 夹具世界只有 1 家详细店，`total` 须置 1 |
| C4/A3 | Σ Tier B `cust.pay` 明细 == `SIM.paySumC`（逐店逐分） | SPEC §2.5 契约 A3 |
| C5/A4 | 外卖恰一次：当日已签收单数 == misc「配送签收」入账笔数，单号无重复 | SPEC §2.5 契约 A4（外卖 `delivSignFromFlow` 恰一次、堂食 `_emitPay` 恰一次、无双算） |

### 3.3 B1–B4 · 回放底层（4 用例，通过）

| 用例 | 断言 | 备注 |
|---|---|---|
| B1 | `SIM2` 快照环 5 份，`maybeSnapshot` 每 7 天补一份、7 天内不补 | |
| B2 | Tier A 只留最近 30 天（`prune` 删 `day < 当日−29`） | 排障见 §2.2 |
| B3 | 总账 4000 条滚动：淘汰累计进 `journalDroppedC`，恒等式仍成立，窗口外 `balanceAt` 返回 `null` | |
| B4 | Tier B sidecar 写盘/恢复往返：元组完整、seq 顺序不变、只留 7 天内；配额失败不打断保存 | |

### 3.4 M1–M3 · 旧档迁移（3 用例，通过）

| 用例 | 断言 | 门控/备注 |
|---|---|---|
| M1 | v2.0 老档读入——逐域一致、cutover 懒补、paidByChannel 读到即补、format 仍为 1；推进 1 天日汇总不重不漏 | 生成类 v2.0 存档（跑 1 天、删 `cutover`、剥 `paidByChannel`）；boot 前须写 localStorage（排障见 §2.2） |
| M2 | 首次启动待迁移旧档——`twin_save_v1_bak` 与待迁移档逐字节一致；已带 cutover 的档再次启动不重写备份键 | 备份键先于 cutover 写入；配额失败记 `backup: false` 不阻塞启动 |
| M3 | 迁移失败可回退——损坏主档走新开局不抛错，随后用备份键 payload 同一恢复函数成功恢复 | `twinSaveRestorePayload` 返回 `!ok` 时走 `twinSaveBootFresh` 新开局 |

### 3.5 T1–T4 · 契约回归、确定性、性能、快进等价（7 用例，通过）

| 用例 | 断言 | 备注 |
|---|---|---|
| T1a | 七系统 invariants 清单齐全（竞争/菜品/口碑/银行/信用/资本/估值） |  counts：45 / 44 / 35 / 40 / 39 / 33 / 64 |
| T1b | 满栈世界可建且 cust2/emp3 就绪，影子对账 2 天全过（整切后七系统仍挂在 V2 上） | SPEC §2.5 契约回归方式：S1/S2/S3 契约用例复跑 + C1 + A3 + A4 |
| T2 | 同种子 42 两次独立建世界、`tick(1440)×3`：Tier B `cust.*`/`emp.*` 事件序列逐条一致，dayStats 逐值一致，现金逐分一致 | |
| T3-F1 | bench 世界 68 店快进 1 天 ≤150ms（预热后 5 个新鲜世界第 2 天，中位数，超预算重测 1 次） | bench 口径（见 §5.2），通过 |
| T3-F2 | bench 世界 1× 实时 5 分钟步均值 ≤1ms（预热后连续 288 步，含一次跨日结算） | bench 口径，通过 |
| T3-info | 满栈世界 68 店快进 1 天中位数（信息性输出，不进预算断言） | 约 358ms，从未达标，口径待 parent 裁决（§5.2） |
| T3-TierB | 单日 Tier B 事件 ≤ 15,000 条 | 通过 |
| T3-F3 | 主存档 30 天达平台期后 ≤4MB，再跑 7 天不续涨（平台期模型，非线性外推） | 通过（`agg.batch` 改走 Tier B 后修好；根因见 §5.3） |
| T4 | 同种子一次 `tick(43200)`（30 天）vs 30 次 `tick(1440)`：现金、累计营收 / 利润、总账（条数 / 淘汰累计 / 金额）、各店累计到店 / 流失 / `cookMin` 均值逐分一致 | 扩到回放窗口内的快照 `snapMarks` 一致 |

### 3.6 H1、R1–R4 · `SIM.reset()` 保留当日统计（5 用例，通过）

| 用例 | 断言 | 备注 |
|---|---|---|
| H1 | 无参 `SIM.reset()` 清掉 cust2 当日统计（新局路径，修复后行为不变） | 特征测试：修复只改 keep 路径，无 opts 时仍全清；H1 不翻转 |
| R1 | 读档路径 reset 保留当日统计——`dayStats` / `rivalCaptured` / `daySummaryDone` / `zones` 不变 | SPEC §5.3 |
| R2 | 新局路径 reset 仍全清——`dayStats` / `rivalCaptured` 空、`daySummaryDone` −1、`seeded` false | |
| R3 | 存档往返保留当日统计——恢复后 `paid` 逐值相等，次日日汇总恰生成 1 条、不重复 | 须用 `createFullSaveWorld`（cust2+emp3+save.js）；日汇总是按店生成（3 家详细店，每天每种恰 3 条，各店 1 条），不是每天 1 条 |
| R4 | 恢复后口碑冲击不双记——同一日界两次触发，同店 queue 冲击仍只记一次 | |

opts 键名以 SPEC §5.2 为准：`SIM.reset({keepCust2DayStats: true})` →
`cust2ResetRuntime({keepDayStats: true})`；`save.js` 两处 `_saveRestoreSim`
调用都补（`:161` 无快照路径最容易漏）。

### 3.7 R5–R10 · 回放 UI（8 用例：R5/R6/R7/R8/R9/R10 通过，R6b/R7b 失败）

| 用例 | 断言 | 状态 |
|---|---|---|
| R5 | 午市高峰链可追溯——任一 `cust.review` 的 `causeSeq` 链上溯 8 环内回到当日 `city.signal`，无断环；`cust.daySummary` 的 `causeSeq` 为当日首个 `cust.demand` 的 seq | 通过（链 5 环：`cust.pay → cust.order → cust.choose → cust.demand → city.signal`） |
| R6 | 日视图数字与结算一致——每店营收 == Σ `store.pay`、日终现金 == `balanceAt(day)`、客流/评价/后厨 == 两类日汇总载荷、无载荷的店显示空态不编数 | 通过（旧日 D=230，cashHistory 回退；现金断言已按 SPEC §3.1/§7.4 重写，见 §5.4；`journalDaily` 比 `byAcct`，形状 bug 已修） |
| R6b | 近期日日终现金——早上 = `balanceAt(D−1)`、晚上 = `balanceAt(D)`（D=243，today=244） | **失败（真问题，§5.4）** |
| R7 | 回放只读——打开投影后推进 60 分钟，投影深比较不变；`replay.js` 无写路径调用（注释除外） | 通过（须等 215 日结束、再跑 1 天到 216 日后再取投影，见 §5.4 注释） |
| R7b | 昨天投影重开不漂移——今日进行中打开昨天投影，推进 60 分钟再打开，数值不变 | **失败（真问题，与 R6b 同根，§5.4）** |
| R8 | 回放不写存档——打开/关闭前后现金、journal、evlog、Tier B 长度与版本号不变 | 通过 |
| R9 | 窗口降级——第 30 天可按日浏览、事件视图按钮置灰（文案原句）；第 31 天不在日期列表；7 天内事件视图可用、行按 `seq` 排序、时间 HH:MM | 通过 |
| R10 | 文案禁令——回放全部界面字符串 grep，禁词出现 0 次 | 通过（禁词表 SPEC §3.5 + 用户长期禁令词；副标题 / 面包屑 / 空态须逐条人工核对，见 §6.3） |

### 3.8 R11a–e、R12 · 进店视察显示值（6 用例，通过）

| 用例 | 断言 | 备注 |
|---|---|---|
| R11a | 结算真相：同日 `ds.revC == SIM.paySumC`（逐店逐分，§6.5.2） | 742500 / 260700 / 363000 分均相等 |
| R11b | 引擎侧：结算后 `SIM.snapshot().lastSettle` 与 `SIM.lastSettle` 同源 | |
| R11c | 同日 `Σ paidBySeg − f.todayPaid == paidByChannel.deliv`，且 > 0（外卖约 25%–35%） | 实测差值 60 / 23 / 46，合计 129 = 31.2% |
| R11d | `CUST2UI.storeToday(s).paid == immStoreVisit(s.id).todayOrders`，`rev` 相等 | |
| R11e | `byChannel.dine + deliv + takeaway == ds.paid`；老档条目（全 0 但 `paid>0`）`byChannel` 为 null | 老档全 0 是「未知」，不是「外卖 0 单」，不许现编数 |
| R12 | 删掉当日日统计后，`immStoreVisit` 回退 `flowState`——`todayOrders == flow.todayPaid`，`todayRev == flow.todayRev` | 无 cust2 世界（`SIM_V1_FALLBACK = true`）跑 1 天 |

### 3.9 E1–E4、G1、G3 · 升级触发线（5 用例，通过）

| 用例 | 断言 | 状态 |
|---|---|---|
| G1 探针 | 上报当前判定：旧阈值 1.0 已废，`EMP3_ESCALATE_U = {0.50, 0.50, 0.50}`、HOURS=2、COOLDOWN=1440 | 通过 |
| E1/E2 分布回归 | 40 档自然经营 14 天（种子 42/7/123，逐小时采样，与 `esc-probe.mjs` 同逻辑）：阈值 0.50 模拟升级 20–45 次（实测 30 次），阈值 1.00 为 0 次；`keepCook` 日 max p50 落在 [0.45, 0.60]、max 落在 [0.55, 0.75]；`cutLost` / `clearBacklog` 小时样本全 0 | **通过**（约 18 秒）。采样不调 `emp3MgrTick`，故分布与阈值常量无关 |
| E3 | 代码常量 == 规格定案；边界 6%（U=0.60）升、5%（U=0.50，恰在阈值上）升、4%（U=0.40）不升；`keepCook` 出餐 8.0 分钟升 / 7.9 分钟不升；旧 P4a 注入 15% 仍升 | 通过。浮点已验证：`1.2*(0.05/0.12) === 0.5` 精确成立 |
| E4 | 不刷屏：同一目标效用连续 6 小时 ≥0.50，24 小时内只升级 1 次；三目标同时达线时同小时最多 3 次升级 | 通过 |
| G3 | 不刷屏：持续信号 48 小时，同目标升级 ≤2 次（冷却 24 小时），同店同目标同日无重复 `emp.escalate` 事件 | 通过。去重键须含 `day`（同店同目标不同日的两次升级是合法的两次事件） |

`sim2-stage3.test.js` 的 P4 已随 `emp3.js` 同批改（阈值 1.0 → 0.50，
注入 `lostRate` 15% → 5%，另加 6%/4% 边界组，SPEC §4.4）。

### 3.10 S1 影子双跑 A/B——差异表与归属（SPEC §2.2）

21 点全部 <0.5%（最大 0.0734%）。非零点 10 个，全归 ① 升级阈值改动：

| 种子 | 非零点 | 差异 | 归属证据 |
|---|---|---|---|
| 42 | 217 日 | 营收 0，现金 +¥126（+0.0068%） | B 214–217 日每天 2–3 次升级（A 为 0）；217 日结算逐分相同（journal 分科、lastSettle、218 日 00:00 现金全同）；现金差来自 218 日上午活动，misc（外卖签收）入账 B 比 A 多 ¥126–¥169（两次探针切块不同，量级一致），系升级后出餐加快、签收提前的时序效应 |
| 42 | 218/219/220 日 | 营收 +0.0582%/+0.0715%/+0.0494%，现金 +¥467/+¥608/+¥793 | 218 日分歧的延续与累积 |
| 7 | 218/219/220 日 | 营收 −0.0676%/−0.0311%/−0.0401%，现金 −¥19/−¥474/−¥730 | B 每天 3–4 次升级（A 仅 216 日 2 次，旧阈值 1.0 偶发触发）；升级不总抬高营收，本种子为负向 |
| 123 | 218/219/220 日 | 营收 −0.0134%/−0.0679%/−0.0734%，现金 −¥24/−¥358/−¥464 | B 每天 1–3 次升级（A 仅 216 日 1 次）；同上 |

归属的排除法依据：v2.0→v2.1 三引擎文件 diff 只有阶段 5 内容
（`sim.js` 47 行、`cust2.js` 23 行、`emp3.js` 25 行）——阈值
1.0→0.50、回退开关（本跑默认关，就绪世界恒走 V2，与 v2.0 同路）、
`agg.batch` 改走 Tier B（不带钱）、`keepCust2DayStats`（本跑不传
opts，走全清，与 v2.0 一致）、`paidByChannel`（只加计数）。无存档、
无界面操作、纯推进的 A/B 跑里，唯一能动营收/现金的改动就是 ①。
三种子分歧一律始于 218 日活动，214–217 日全同。

### 3.11 旧版编号对照（第二版计划 → 第三版现行）

| 第二版 | 现行 | 说明 |
|---|---|---|
| A1/A2 | S2/S2b | V2 内侧对账 7 日 |
| B1–B4 | B1–B4 | 不变 |
| B5 | R6（日视图） | 现金断言按规格重写；`journalDaily` 比 `byAcct` |
| B5c | R6b | 近期日现金口径（失败，真问题） |
| B6 | R5（链）+ R9（窗口）拆分 | `dayEvents`/`dayDetailEvents`/`chain`/`windows` 的断言分属 R5/R9 |
| R7 | R7 | 不变（等 216 日后再取投影） |
| R7b | R7b | 不变（昨天投影漂移，失败，真问题） |
| R8 | R8 | 不变 |
| C1 | S1 | 影子双跑 A/B |
| C2 | C2/S4 | 开关守卫（两角度） |
| C3 | C3 | 已退役核对 |
| C4/C5 | C4/C5 | A3/A4 |
| D1/D2 | M1/M2 | 生成类 v2.0 存档替代 fixtures 夹具，跳过取消 |
| D3 | M2/M3 | 备份键与回退（源码自查 → 真跑） |
| E1/E2 | T1a/T1b | 契约回归 |
| F1/F2/F3 | T3-F1/T3-F2/T3-F3（+ T3-info） | bench 口径；满栈只作信息性输出 |
| G1–G4 | G1/E1/E2/E3/E4/G3 | 分布回归 + 边界 + 不刷屏 |
| H1/H2 | H1/R1–R4 | reset 保留当日统计 |
| I1–I3 | R11a–e/R12 | 视察口径 |

## 4. 未决口径（需系统组 / 主 agent 裁决，测试组不擅自定）

1. **T3 满栈性能口径**：见 §5.2（满栈性能专项 vs 预算口径重定，二选一）。
   现文件以 bench 口径 + T3-info 绕过——T3-F1/F2 通过，但满栈超标的真问题
   未解决，只是未进断言。
2. **F2 均值口径**：288 步含一次跨日结算步（实测 85–145ms，单步吃掉
   288ms 均值预算的一半以上）。若均值含结算步，预算 1ms 几乎不可达；
   若只计量日内步，中位数 0.86–0.98ms 贴线。需规格稿明确是否排除结算步。
   （现文件 T3-F2 用 bench 世界通过；满栈均值 2.07ms 只作 T3-info 输出。）
3. **sim-perf 预算测试的预算/环境问题**：见 §5.5（v2.0 代码在当前 VM 上
   亦超标，A/B 探针已证非 v2.1 回归；预算重定或测试口径调整待 parent 定）。

## 5. 阻塞项与真问题

### 5.1 （已关闭）F3 存档体积：`agg.batch` 改走 Tier B 后修好

- 实现落地前 30 天主存档 7.89MB（`evlog` 占 89%，其中 `agg.batch`
  28,140 条占 75%）；代码组已按 ledger.js 设计稿把 `agg.batch` 改走
  `_evB`，T3-F3 现已通过。体积模型为平台期模型（evlog 30 天滚动、
  journal 封顶 4000、cashHistory 封顶 120，30 天后不再线性增长），
  断言为「平台期 ≤4MB + 再跑 7 天涨幅 ≤10%」，不用线性外推。根因与
  修法记录在此备查，不再阻塞。

### 5.2 T3 满栈性能超标（口径待 parent 裁决，测试组不擅自放宽）

- 150ms / 1ms 预算当初按精简/bench 世界标定（v2.0 D3：137.79ms）。
  满栈世界（cust2+emp3+配送）68 店 1 天中位数约 **358ms**（安静进程
  下复现，非纯噪声；多次测量 346 → 435 → 492/417ms），5 分钟步均值
  **2.07ms**（中位数 0.93ms，p95 2.19ms，最大 85.3ms = 跨日结算步）。
- 现文件 T3-F1/F2 按 bench 世界断言（通过），满栈中位数只作 T3-info
  信息性输出（约 358ms，「口径待 parent 定」）——满栈超标问题被绕过
  而非解决。
- 处置二选一（由规格稿 / 主 agent 定）：① 满栈性能专项（cust2/emp3
  每 5 分钟切片开销是主要增量）；② 预算口径重定（精简世界 150ms +
  满栈另立 SLO，如 400ms）。在裁决前 T3-info 保持信息性输出——
  它是整切的门（SPEC §2.3 回退条件 ④：快进 1 天连续 3 次 >150ms 即回退）
  在满栈口径下的真实状态。

### 5.3 （已关闭）S1/M1/M2/R7 的 run5 失败是陈旧模块假象

- run5（48 测试，43 通过 / 5 失败）的 S1/M1/M2/R7 失败经核查全部是
  文件边跑边改造成的：run5 执行期间测试文件被改写，vitest 加载的是
  旧模块（R7 当时只有 1 次 tick，`today=215` 的旧值；M1/M2 的行号
  与当时代码对不上）。run6 在文件稳定后重跑：48 测试 **47 通过 /
  1 失败**（仅 R6 的 `journalDaily` 形状错），S1/M1/M2/R7 全部通过。
  教训：**长测试文件跑动期间不得改文件**（AGENTS.md「同文件编辑
  不可并行」的另一面）；失败先核对行号与当时文件版本再定性。

### 5.4 回放早晚现金各偏大一日（R6b / R7b，新发现的真问题，待代码组修）

- SPEC §3.1 / §7.4 R6 定：日终现金 = `SIM2.balanceAt(day)`；早上 =
  `balanceAt(day−1)`、晚上 = `balanceAt(day)`。`balanceAt(X)` =
  `openingC + journalDroppedC + Σ day≤X 的 journal`（`ledger.js:154`），
  对过去日已冻结。
- 实现 `replay.js` `_replayCash` 现为：早上 = `balanceAt(day)`、
  晚上 = `balanceAt(day+1)`，各偏大一日。后果有二：
  ① 晚上读的是次日进行中的账：214 日投影在 215 日 10:30 打开是
  ¥654,577.84，到 11:30 再打开变成 ¥654,838.84（+¥261，R7b 实测）；
  ② 早上读的其实是当日终（`balanceAt(day)`），早上账上显示值偏大一日。
  分科汇总同理：`journalDaily[day+1]` 是次日累计账（R7b 同期
  `misc.inC` 105,900 → 132,000，同样 +¥261），不是冻结的日结。
- 关键修正（探针验证）：旧日（`balanceAt` 已剪枝）时 `cashHistory` 回退
  恰好给出规格正确的值（D=230：早上 646,783,100 = cashHistory[229]、
  晚上 691,799,300 = cashHistory[230]）——偏大一日只在 journal 窗口内
  （约最近 10 天）的近期日咬人。实现的两条路径自相矛盾：cashHistory
  回退按正确映射（早上 D−1 / 晚上 D）写，balanceAt 路径却按错误映射
  （早上 D / 晚上 D+1）写。
- 修法（代码组，测试组不改生产代码）：早上 = `balanceAt(day−1)`、
  晚上 = `balanceAt(day)`；分科汇总取冻结的日结来源（Tier A
  `fin.daysettle` 载荷，或日界时快照的 `journalDaily`），不要每次重读
  次日累计账。修好后 R6b、R7b 应同时变绿。R6（旧日段）、R7（等 216 日
  后再取投影）已通过，不受影响。
- **后续（2026-12-11，裁决 9，已修好）**：上述 balanceAt 口径已废止——探针证实 `balanceAt(D)` 是结算前现金（214 日少报 ¥383,378），规格改为 `endCash(D)`（主取 `cashHistory`、当日取 `balanceAt(D)`、缺失时重建 `balanceAt(D)+settleNet(D)`）。代码组已按裁决 9 实现，R6/R6b/R6c 全绿；本节旧修法段落作废，以 SPEC §3.1/§7.4 与裁决 9 为准。
- 历史注记：R6 曾有注释称“`balanceAt(day+1)` 才是日终现金、规格是笔误、
  实现为准”——是错的，已按 SPEC §7.4 纠正，现金断言现按规格写。

### 5.5 整切副作用：legacy 夹具世界客流全 0（已修测试夹具；sim-perf 预算另见下）

- 根因（已实证）：阶段 5 整切把 V1 到店路径收到 `SIM_V1_FALLBACK`
  开关后（`sim.js` `_flowStep` / `_custTick`：`ready` 为假且开关关时
  两路都不跑），无 cust2 的 legacy 夹具世界客流全 0。探针（bridge 式
  世界）：开关关时 `tick(300)` 后 `today.customers = 0`；开关开时
  `= 45`。v2.0 的守卫是 `!CUST2_READY`（无 cust2 即走 V1），v2.1 改为
  `SIM_V1_FALLBACK && !CUST2_READY`，legacy 夹具未跟进置位。
- 影响：全量回归 5 个测试失败（`bridge` / `citystats` / `delivery` /
  `sim` / `sim-perf` 各 1 个，均为 `expected 0 to be greater than 0`），
  孤立重跑亦复现（非并行负载抖动）。
- 修复（测试组，**只改测试夹具，未动生产代码**）：5 文件 6 处建世界后
  置 `SIM_V1_FALLBACK = true`（SPEC §7.1 S4：无 cust2 的测试夹具同款
  置位，与 `createSim2World` 一致）——`bridge.test.js` 的 `freshGame`、
  `citystats` / `delivery` / `sim` 的 `beforeEach`、`sim-perf` 的
  `mkLean` 与 `mkFull`（后者仅 `!withCust2` 时置位；带 cust2 时走 V2
  不置位）。开关开的世界精确复现 v2.0 语义（旗舰店逐客、其余店聚合）。
  重跑：5 文件 **82/83 通过**，仅剩 sim-perf 预算测试。
- sim-perf 预算测试（68 店 218ms vs 150ms）：**不是 v2.1 回归**。
  A/B 探针（同进程同世界连续测，`/tmp/stage5-perf-ab.mjs`）：v2.0
  `sim.js` 中位数 280.4ms（229/277/280/315/404，customers=3167）
  vs v2.1 开关开 293.7ms（214/254/294/295/314，customers=3167）——
  同一量级（~5%，噪声内）；开关关（零客流）83.7ms，系真空通过。
  结论：mkLean 68 店世界在当前 VM 上 v2.0 代码亦超 150ms 预算，
  预算测试的失败是预算/环境问题（v2.0 全量 877 绿应是在更快/更安静
  的时刻跑出），待 parent 裁决（预算重定 / 测试口径调整 / 性能专项）。
  另：全量回归里的 `sim2-stage2` D3 失败（5 分钟步均值 14.9ms vs
  10ms）是并行负载噪声，孤立重跑通过（基线 0.168ms，cust 世界
  1.227ms 仅报告）。

## 6. 端到端与浏览器验证规程

### 6.1 一键命令与单独跑法

```bash
cd ~/workspace/game-dev/sandbox && ./test-all.sh   # Vitest 全量 + Playwright 冒烟
npx vitest run                                       # 全部单元测试
npx vitest run tests/unit/sim2-stage5.test.js        # 只跑阶段 5 骨架
node tests/unit/esc-probe.mjs 40                     # 触发线探测（约 18 秒，非 Vitest）
```

### 6.2 冒烟跑的是旧版原型——浏览器验证须另起服务跑 twin-repo

`test-all.sh` 的冒烟（`tests/e2e/twin-smoke.mjs`）跑的是
`ui-framework/prototype/twin.html`，**可能滞后数个版本**（AGENTS.md
2026-12-08 教训：`build-twin.mjs` 读 twin 仓库内 `sandbox/` 镜像，
改完须先同步镜像再拼版，否则构建静默报“已是最新”）。
**阶段 5 的浏览器验证一律另起服务跑 `twin-repo/twin.html`**，不要只看
`test-all.sh` 的冒烟结果：

```bash
# 在 twin-repo 起静态服务（端口自定，如 8899，避免与 test-all.sh 的 8896 冲突）
cd ~/workspace/twin-repo && python3 -m http.server 8899
# Playwright 打开 http://127.0.0.1:8899/twin.html，收 pageerror / console error
```

### 6.3 e2e 清单（Playwright，待回放 UI 拼版后补脚本）

| 项 | 做法 | 通过线 |
|---|---|---|
| 回放入口 | 财务中心「现金与日结」页点日汇总行进回放；门店详情卡「看看这家店前几天」深链 | 弹层打开，标题为「X月X日那天」，无 pageerror |
| 按日浏览 | 近 30 天日期列表 → 点一天 → 四行数字（结单/客流/评价/后厨/账上剩） | 数字与该日 `dayProjection` 一致；超出 30 天只剩总数 +「估算」标注 |
| 逐事件浏览 | 日视图内切换事件视图（7 天内） | Tier B + Tier A 按 seq 交错；点一行展开 `causeSeq` 链 ≤8 环；链断处写「更早的记录已经归档」 |
| 窗口降级 | 8 天前的日子点事件视图 | 按钮置灰 +「那天的逐条记录已经归档，只剩当天的总数」；按日浏览仍可用 |
| 只读 | 打开回放后推进时钟、关弹层 | 投影不变；关闭前后现金/journal/evlog/Tier B 长度不变（R8 的浏览器版） |
| 文案禁令 | 回放 UI 文案逐条看（`game_ui_copy_audit` 技能） | 无「回放/重演/快照/事件/日志/状态机/序号/Tier/因果链/模拟/系数/模型」等词进界面；无架构术语、无功能清单式副标题 |
| 旧档迁移 | v2.0 存档（线上 v2.0 档）读入 v2.1，检查 `twin_save_v1_bak` 已写、`cutover` 已标、逐域一致，推进 1 天 | 与 M1 同口径；备份键先于 cutover 写入（配额失败时启动返回记 `backup: false`） |
| 回退流程 | 置 `SIM_V1_FALLBACK = true` + 从 `twin_save_v1_bak` 恢复，推进 1 天跑对账 | SPEC §2.3 四步顺序不可换；回退后进度回到整切前存档点 |
| 七系统面板 | V2 引擎下七系统面板逐个打开有真实数据 | 沿用现有 e2e 骨架扩写（DESIGN §9） |

## 7. 交付物

| 文件 | 内容 |
|---|---|
| `tests/unit/sim2-stage5-plan.md` | 本计划（第三版） |
| `tests/unit/sim2-stage5.test.js` | 验收骨架：50 用例（1073 行；run8：47 通过 / 3 失败——R6 形状断言已修正并单独重跑通过，R6b/R7b 为 §5.4 真问题，见 §8） |
| `tests/unit/sim2-stage5.js` | 共享夹具：门控探测、存档世界（`createSaveWorld` / `createFullSaveWorld` / `createSaveEmp3World`）、视察世界、性能测量（`medianFullDayMsWithRetry` / `meanStep5MinMs`）、存档体积测量、触发线分布采样（与 `esc-probe.mjs` 同逻辑） |
| `tests/unit/sim2-shadow.js`（改动） | 新增 `shadowAB`（A/B 对账）、`createReplayWorld`、`replayReady`、`v20BaselineAvailable`、`v20Read`；`createCustWorld` / `createEmp3World` 支持读源覆盖（默认磁盘，行为不变） |
| `tests/unit/bridge.test.js`、`citystats.test.js`、`delivery.test.js`、`sim.test.js`、`sim-perf.test.js`（各 1–2 行） | 整切副作用修复：建世界后置 `SIM_V1_FALLBACK = true`（§5.5），只改测试夹具 |

## 8. 当前运行结果（2026-12-11）

- `npx vitest run tests/unit/sim2-stage5.test.js`（run8，50 用例）：
  **47 通过 / 3 失败**（R6、R6b、R7b）。R6b/R7b 是 §5.4 的真问题
  （近期日现金偏大一日 / 昨天投影漂移 +¥261）；R6 是 `journalDaily`
  形状断言写错——探针已证 `proj.journalDaily` 与
  `journalDaily[D+1]` 均为整条 `{inC, outC, byAcct}` 且逐值相等，
  正确断言是整条比整条（`proj.journalDaily` vs `journalDaily[D+1]`），
  只比 `byAcct` 一侧是错的（run6 的失败与 run8 初版的失败恰为两种
  镜像写法）；修正后 R6 单独重跑**通过**。run6（48 测试，47/1）与
  run5（48 测试，43/5）的 S1/M1/M2/R7 失败是陈旧模块假象，见 §5.3。
  run7 在 189 秒时被运行时终止（SIGTERM），无结果。
- 全量 Vitest 回归（`npx vitest run`，legacy 修复前的文件版本）：56 文件，
  **7 失败 / 49 通过；11 失败 / 915 通过 / 1 预期失败（927）**。
  其中 stage5 占 5（陈旧模块假象，run6 已澄清）；legacy 零客流占 5
  （已修，§5.5）；`sim2-stage2` D3 占 1（并行负载噪声，孤立重跑通过）。
- 全量 Vitest 回归（`npx vitest run`，legacy 修复后最终版，`/tmp/stage5-full2.log`）：
  56 文件，**54 通过 / 2 失败；925 通过 / 3 失败 / 1 预期失败（929）**。
  仅剩 3 个失败，全部是已知真问题 / 待裁决项：sim-perf 预算测试
  （§5.5，v2.0 代码在当前 VM 上亦超标，非 v2.1 回归）、R6b 与 R7b
  （§5.4，回放现金偏大一日，待代码组修 `replay.js`）。R6、S1、M1–M3、
  全部 legacy 零客流测试与 D3 在最终全量里均通过。
- **后续（2026-12-11，run10）**：R6b/R7b 已按裁决 9 修好并变绿；全量最新为 929 通过 / 1 预期失败（930），冒烟 15/15；本节 run8 与全量数字为历史记录，以最新结果为准。
- 5 个 legacy 文件修复后重跑：**82/83 通过**，仅剩 sim-perf 预算测试
  （68 店 218ms vs 150ms；A/B 探针证非 v2.1 回归，见 §5.5）。
- C1 影子双跑 A/B：21 点最大差 **0.0734%**（<0.5%），10 个非零点已
  逐项归属 ① 升级阈值改动（§3.10，含排除法依据与三种子实测）。
- E1/E2 分布回归：阈值 0.50 模拟升级 **30 次**（验收带 20–45），阈值 1.00
  为 **0 次**；`keepCook` 日 max 0.624 / p50 0.517，与规格表 1 一致。
- 探针（`/tmp`，不进仓库）：`stage5-probe.mjs`、`probe5–probe10.mjs`
  （回放 API、C1 归属、R3 每店 1 条、esc 计数、R6 旧日 cashHistory 回退值）、
  `stage5-perf-ab.mjs`（v2.0/v2.1 sim.js A/B 性能对照）。
