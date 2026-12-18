# twin 桌面游戏 v2.5 · 开发规格（系统组定案）

> 状态：定案稿（2026-12-11，系统组负责人签发）。用户已全权授权，设计选择题按推荐值直接定案，不必上报。
> 基线：线上 v2.4（md5 `8f4ed7e9a50ca9f64a579a2a327a8269`，`TWIN_GAME_VERSION v2.4`）。
> 本批范围一句话：**监管类全量（市监/消防/环保/职业打假）+ 批次污染（接 KITCHEN 台账召回）+ save.js 入 BLOCKS**。
> 只做规格，不改源码。开发组照此文档写代码；测试组照 §4 验收剧本跑 e2e。
>
> 依据稿件：`CRISIS-DESIGN.md`（§3.1/§3.3/§5/§6/§7.2/§13/§15/§17）、`KITCHEN-DESIGN.md`（§7）、`CREDIT-DESIGN.md`（§5.1/§5.2/§7/§8）。
> 已核对现状：`crisis/crisis.js`（1562 行，一期 + v2.2 追责线 + v2.3 二期四项）、`kitchen/kitchen.js`（804 行）、`credit/credit.js`（990 行）、`crisis-interface-check-2026-12-11.md`、`twin-repo/CHANGELOG.md`（v2.3/v2.4 两节）、`save.js`（831 行）、`twin-repo/scripts/build-twin.mjs`（BLOCKS 表）。

---

## 0. v2.3 / v2.4 已落地什么（本批的起点，不重复做）

| 已落地 | 位置 / 口径 | 本批关系 |
|---|---|---|
| 危机一期全链：苗头（XRISK 挂载）→ 2/3/4 级，时间窗 5/2/1/7–15 天，保护期 214–243 只出苗头、244 开 2 级、251 开 3–4 级，并发 ≤2、重大 60 天 ≤1 | `crisis.js` 全文；`CRISIS_PARAMS`（约 57–160 行） | 直接复用，只加监管分支与批次分支 |
| 食安 / 投诉发酵 / 劳资三类信号权重与 `crisisSignalWeights`（约 415 行）、`crisisDayStep`（约 1090 行）、`crisisComboMet`（约 937 行）、`crisisFineAmount`（约 623 行） | 同上 | 监管权重与达标线以新增分支接入，不改现有三类分支 |
| 四中心处置动作表 `CRISIS_ACTIONS` 全量（含 `regulatorComm` 监管沟通、`lawyerLetter` 律师函、`thirdTest` 第三方检测、`qaVeto` 质量安全封店） | `crisis.js` 约 170–220 行 | 直接取用；打假 `fakeSettle` 私了 / `fakeLitigate` 应诉已落表（约 197–198 行）但标注「二期启用」，**本批启用** |
| v2.3 二期四项：① 声明反噬（热度 +20、冲击加倍）② 行政处罚结案调 `credit.record('公共', …)` ③ 股价冲击占位（`crisisApplyShareShock`，无资本事件口时 `shareShockPending=true`）④ 抹黑反制全线（查证 → 固定证据 → 律师函 → 平台下架 → 向对手索赔） | `crisis.js` 约 700–900 行；CHANGELOG v2.3 | 抹黑全线已做完，本批不动；股价冲击仍占位（见 §5） |
| 信用落账口：`GAME.mut.credit.record(cat, kind, ref, opts)`（`credit.js:209`），`opts={day?, amount?, days?, level?, note?}`，返回 `CR{id:'CR'+seq}` | `credit.js:209`，`creditInstall()`（:799–827）注册 | 本批继续用，但须补双写（见 §1.5 的关键修正） |
| 厨房域：`batches: []` 只有字段预留（`kitchen.js:164`）+ 恢复守卫补空数组（`:184`）；全仓无任何批次写入、读取、反查函数（无 `batchTrace`、`kitchenExpiredCount`） | `kitchen.js` | 见 §2 判定结论：本批必须补最小可用台账 |
| save.js 未入 BLOCKS（v2.4 已知问题）：`sandbox/save.js:92` 的 `TWIN_GAME_VERSION` 仍为 `'v1.8'`，`:826` toast 字面仍为 `'· v1.8'` | `save.js`、`build-twin.mjs`（BLOCKS 表无 save.js 条目） | 见 §6 |

---

## 1. 监管类全量：市监突击检查、消防检查、环保油烟、职业打假

### 1.1 模型：一个 kind，四种 sub

- `kind='监管'`，新增进 `CRISIS_KINDS_ALL`（现为 `['食安','投诉发酵','劳资','抹黑']`，`crisis.js:167`）。`sub` ∈ `市监突击检查 / 消防检查 / 环保油烟 / 职业打假`（CRISIS 稿 §3.3 四原型，名称照稿）。
- 苗头挂载：`CRISIS_XRISK_CAT['监管']='法律'`（稿 §1/§2：监管类 → 法律类；现表只有食安→食品安全、投诉发酵/劳资/抹黑→经营）。
- 责任中心：`CRISIS_DEPT['监管']='法务合规中心'`（处置主入口在法务工作台；质量安全中心保留封店否决入口）。
- 升级链与时间窗：**沿用 §5 四级链，不另设**——苗头 5 天 / L2 2 天 / L3 1 天 / L4 官方 7–15 天（种子定，`crisisWindowFor` 现成）；降级只发生在 2→1，3 级起只止升收尾；保护期与并发/频率封顶（并发 ≤2、重大 60 天 ≤1、一般 30 天 ≤2）与现有三类共用同一套闸门（`crisisOpenCase`/`crisisEscalate` 现成）。
- 读档恢复：沿用 `crisisRestore()`（`crisis.js:339`）现有行为——进行中危机窗口按剩余天数恢复（已到期者顺延至次日，不立即判到期），读档当天不触发升级判定，7 天读档宽限照旧。

### 1.2 触发源与权重派生（读信用公示 / 纳税等级 / 食安记录）

权重在 `crisisSignalWeights(store, day)` 内新增 `'监管'` 一路返回；判定沿用 `crisisDayStep` 现有模式（按店逐日、按「日 + 事件 id」种子判定，`crisisSeedRand(day, '监管|' + store.id)`）。品牌层信号对全部门店同乘，门店层信号按店现算。

| 原型 | 触发源（只读现有域，全部守卫） | 权重规则（新增参数见 §3） |
|---|---|---|
| 市监突击检查 | ① `GAME.sel.creditPublicActive()` 中有公示中的食安记录（kind 为 `食品安全处罚` 或既有 `食安处罚`）；② 任一食安类危机升到 3 级后 30 天内；③ `GAME.sel.creditTaxGrade()==='D'` | 基线 `regBaseWeight`；① 或 ② 成立 ×`regPublicMult`(3)；③ 成立 ×`regTaxDMult`(2)；涉事店 health<65 再 ×2。三种信号全无时只剩基线（低频，不为零——市监有日常抽查） |
| 消防检查 | ① 门店装修 / 扩张项目验收临近（7 天内）；② 食安类危机升到 3 级后 30 天内（联动检查） | 基线；① 成立 ×3；② 成立 ×2。验收日读口：以 `proj.js` / `expand.js` 现有验收字段为准，开发组在拼接时核对字段名后写入实现笔记；**若无可读验收日，退化为纯基线 + ②**，不得为消防另造项目状态 |
| 环保油烟 | 居民区门店投诉中「油烟 / 噪音」类未处理投诉 7 天内攒够阈值 | 未攒够为 0；攒够（≥`regComplaintThreshold`=3 起）权重打开为 1（必亮，与「吃出异物」`hygieneN` 规则同模式）。「居民区」区位因子不做（无门店区位字段可读），只认投诉信号 |
| 职业打假（广告法） | 菜品宣传与实物不符类未处理投诉 7 天内攒够阈值 | 同上：未攒够为 0；攒够（kind 含 `宣传`/`广告`/`不符`，≥3 起）权重打开为 1。**极限词文案扫描不在本批**：营销活动文案无结构化字段可读，需营销侧先结构化文案，列为已知缺口（见 §5） |

- 投诉信号读口：复用 `crisisUnhandledComplaints(storeId, days, day, keyHit)`（`crisis.js:374`），`keyHit` 按 kind 子串匹配（环保：`油烟`/`噪音`；打假：`宣传`/`广告`/`不符`）。**前置条件**：现行投诉生成器不产生这两类 kind（已核对 `customers.js`：`custAddComplaint` 的 kind 由调用方传入，现无油烟/噪音/宣传类产生点）。开发组须在投诉生成处补两类 kind 的产生条件（居民区门店油烟投诉、宣传不符投诉），否则环保/打假苗头永不亮——这是本批监管触发源的最小前置，不做即验收 R4/R5 无法跑通。
- 打假权重追加规则：一年内私了 ≥3 次，打假人权重 ×2（稿 §6.2「被当成软柿子」）。计数源：`crisisState().counters` 新增 `fakeSettleDays: []`（每次 `fakeSettle` 成功记当日 day；365 天内计数）。老档缺该字段时补 `[]`。
- `crisisSignalAlive`（`crisis.js` 约 1090 行）新增 `'监管'` 分支：信号存续 = 当日现算监管权重 >0（投诉驱动型：未处理投诉仍 ≥ 阈值；品牌驱动型：公示/纳税信号仍在）；信号已消 → 苗头自行消解（与现有三类同规则）。

### 1.3 处置动作（从 §6 各表取用，不新增工作台）

| 动作 | 入口（现行工作台） | 成本 | 效果（本批定案） |
|---|---|---|---|
| 监管沟通与整改报备 `regulatorComm` | 法务合规中心 | ¥0 | 4 级处罚降一档的必要条件；市监类结案前置（已实现，L4 达标组合已含） |
| 律师函 `lawyerLetter` | 法务合规中心 | ¥1 万 | 打假类：50% 概率打假人撤索赔（种子判定，按 case id 定，`CRISIS_PARAMS` 新增 `fakeLetterDropRate: 0.5`；与稿 §6.2 同概率口径）。撤索赔后案件按 L2 达标路径止升收尾。对真实投诉者发函仍反噬（热度 +30，现有抹黑线规则复用） |
| 打假人私了 `fakeSettle` | 法务合规中心 | ¥2 万（稿价 ¥1–3 万取中值，表已落） | **本批启用**：快速了结，案件止升（计入 L2/L3 达标组合）；留「被打假成功」事实（内部 `log` 留痕 + `counters.fakeSettleDays` 记 1 次）；**信用不落账**（稿 §6.2 原文）。私了后该案不再产生罚款与公示 |
| 打假人应诉 `fakeLitigate` | 法务合规中心 | ¥2 万 + 7 天（表已落） | **本批启用**：应诉后设 `c.litigateUntil = day + 7`；7 天期满按种子判定胜负（胜率 `fakeLitigateWinRate: 0.5`，按 case id 定，新增参数）：胜 → 公示澄清（`feedAdd` + `log`），索赔免除；败 → 按 §1.4 索赔定额扣款并落账（见 §1.5）。应诉等待期内案件不升级（窗口顺延，与保护期闸门顺延同机制） |
| 内部调查 `investigation` | 审计风控中心 | ¥2 万 | 结论池 `CRISIS_PARAMS.findings` 新增 `'监管'` 行：`['证照过期未续','后厨整改不到位','消防通道被占用','油烟净化设备故障','广告文案用了极限词']`（种子预定，调查 2 天后揭晓，复用 v2.2 追责线机制）。声明反噬规则同样适用（声明在先、结论证实自家问题 → 热度 +20、冲击加倍） |
| 第三方检测 `thirdTest` | 审计风控中心 | ¥3.5 万/批次 | 监管类开放（市监抽检复检、环保油烟净化检测）。检出 / 未检出的结算复用现有实现（未检出 heat −30 最强澄清证据；检出 heat +5，须跟进封存/整改才止升）。批次污染案的检测语义见 §2.4 |
| 门店停业整顿 `closureSuggest` / 质量安全封店 `qaVeto` | 审计风控 / 质量安全中心 | 停业期营收损失（真实机会成本） | 市监 / 消防案 3 级止升最强动作；不足 3 天效果减半（现有规则复用） |
| 按整改单逐项整改 `rectify` | 审计风控中心 | ¥0 | 4 级达标必要项（督办跟踪，现有规则复用） |
| 应诉 / 和解 `lawsuitSettle` | 法务合规中心 | 和解金按标的 | 涉诉时 4 级达标必要项（现有规则复用） |

### 1.4 罚款量级（§13，种子定额，走 money 总账）

`crisisFineAmount(c)`（`crisis.js:623`）现按 `fineRange[c.kind]` 取值。监管类按 sub 分表，新增 `CRISIS_PARAMS.fineRangeReg`（按 sub）：

| sub | 罚款区间 | 依据 |
|---|---|---|
| 市监突击检查 | ¥2–10 万 | CRISIS §13 `CRISIS_FINE_FOOD`（食安 ¥2–10 万） |
| 消防检查 | ¥0.5–3 万 | CRISIS §13 `CRISIS_FINE_FIRE_ENV` |
| 环保油烟 | ¥0.5–3 万 | 同上 |
| 职业打假 | 不走罚款，走索赔定额 ¥1–3 万/轮（种子定额，新增 `fakeClaimRange: [10000, 30000]`） | CRISIS §13「职业打假索赔：商品价款 3–10 倍，小额批量 ¥1–3 万/轮」。若玩家已私了（`fakeSettle`）或应诉胜诉，结案不再重复扣索赔；应诉败诉或未采取任何打假动作而升到 4 级，结案时按索赔定额扣款并落账 |

- 罚款定额种子：沿用 `crisisSeedRand(0, 'fine|' + c.id)`（结案时一次定额，读档重算一致）。
- 单次罚款封顶：≤ 涉事店一个月净利润量级（稿 §10 原文；实现上沿用现有 `crisisFineAmount` 的区间钳制，不另设公式——区间本身已按此尺度定）。

### 1.5 处罚落账与梯度联动（本批关键修正）

**现状核对（v2.3 的缺口，必须修，否则本批梯度验收无法通过）：**

- `crisisFileCreditRecord`（`crisis.js` 约 756 行）只调 `GAME.mut.credit.record('公共', kind, ref, {level:'不良'})`，只写 `credit.ledger`，不写 `credit.public`。
- 但 `creditComputeTier`（`credit.js` 约 411 行）的公示计数只读 `st.public`（`pubActive = st.public.filter(status==='公示中'||'修复审核中')`），ledger 里的公共条目**不进梯度**；`GAME.sel.creditPublicActive()`（`:495`）同样只读 `st.public`。
- 结论：v2.3 的处罚落账在信用报告公示区不可见、梯度不动。`creditAddPublic`（`credit.js:346`）是现成的双写函数（写 `st.public` + 内调 `creditRecord`），只差未注册到 `GAME.mut.credit`（`creditInstall()` :799–827 只注册了 `record/applyRepair/applyTaxReeval/noteInquiry`）。

**定案：**

1. `credit.js` 在 `GAME.mut.credit` 上新增 `addPublic(kind, title, opts)` 暴露（注册一行 `creditAddPublic`，**不改任何梯度公式、公示期表、修复流程**）。`crisisFileCreditRecord` 改调 `addPublic`。
2. 落账 kind 名统一为 CREDIT 稿 §5.1 表述（`CRISIS_CREDIT_KIND` 现用 `'食安处罚'` 与稿表 `'食品安全处罚'` 不一致；kind 只影响展示与 §8 同类再犯翻倍判定，不影响梯度档位——梯度只数公示中的条数）：

| 案件 | credit kind（`addPublic` 第 1 参） | 公示等级（`opts.level` → 公示期，CREDIT §5.2：轻微 30 / 一般 90 / 严重 180 天） |
|---|---|---|
| 食安案（含市监突击检查） | `食品安全处罚` | `严重`（180 天） |
| 劳资案 | `用工处罚` | `一般`（90 天） |
| 消防检查 | `消防/安全处罚`（CREDIT §5.1 已有） | `一般`（90 天） |
| 环保油烟 | `环保处罚`（新增 kind 名） | `一般`（90 天） |
| 职业打假（应诉败诉 / 未处置升 4 级） | `广告处罚`（新增 kind 名） | `一般`（90 天） |
| 其余行政处罚 | `经营异常` | `一般`（90 天） |

3. 现有三类（食安/劳资/投诉发酵）的落账**一并切到 `addPublic`**（CRISIS §7.2 原文就是「落一笔公共记录」，v2.3 的 ledger-only 实现与稿子字面不符）。老档 ledger 里已有的公共条目不追溯补 `public` 记录（不造历史，CRISIS §14 同口径）。
4. 修复线：处罚记录的修复走既有 `creditApplyRepair`（法务发起，审核 `repairReviewDays`=10 天；义务已履行 + 最短公示期满才能申请；修复后 90 天内再犯同类公示期翻倍——`creditAddPublic` 内已实现）。
5. 保护期 / 读档宽限：`creditRecord` 内的 `noTier` 降级规则（保护期内负面事实只记提示级、读档宽限内永不进梯度）照旧；验收剧本须在保护期外（≥244 天）跑梯度断言（见 §4）。

**梯度联动验收口径（量化，测试组按此断言）：**

- 落账后 `GAME.sel.creditPublicActive()` 含该条（`status='公示中'`，`publicUntil = 落账日 + 公示期`）。
- `GAME.sel.creditTier()`：首条公示中 → 1 档（关注）；同一窗口内第二条公示中 → 2 档（不良）；2 档的后果（授信冻结、供应商先款后货、房东押金 3 个月、平台结算压档）按 CREDIT §6/§7 现有实现生效，危机侧不另验。
- 公示期满后可申请修复（义务已履行：处罚结案扣款时即记履行标记；修复申请 → 审核 10 天 → 记录转「已修复」），修复后按 `creditRecomputeTier` 的观察期规则回落（2/3 档结清后 30/60 天观察期 → 回 1 档 → 回 0）。公示期满本身不自动回落（public 记录无自动到期流转，须经修复线流转，见 §5 已知问题）。
- `GAME.sel.creditReport()` / 信用报告公共信息区可见该条；`GAME.sel.creditBankFeed()` 读数随之收紧（银行侧现有公式，不改）。

### 1.6 口碑冲击（监管类新增行）

CRISIS §7.1 无监管行，本批新增 `CRISIS_PARAMS.impulse['监管']`（定案值，开发时只改此表）：

| 级 | 上班族 | 学生 | 家庭 | 游客 | 连带 |
|---|---|---|---|---|---|
| L2（发酵止步） | −1 | −2 | −3 | −2 | 0 |
| L3（爆发） | −2 | −3 | −5 | −3 | 0（监管处罚是单店事，不连带同城他店） |

- 定案理由：监管类不是吃出问题，不伤家庭层如食安（−10）；市监/打假主要伤信任，取食安发酵行与劳资行之间的量级。冲击只走 `addImpulse`（升级落定时一次性，同一级别只落一次，单店单层封顶 −12 不变）。
- 不双算：监管结案的信用落账不另带 impulse；CREDIT §5.2「公示外溢游客 −4 / 学生 −2」行**本批不单独实现**（与 §7.1 L3 行重叠，另落即双算；留待信用侧统一实现，见 §7 需裁决项）。

### 1.7 达标线（`crisisComboMet` 新增监管分支，质量线沿用）

现有 `crisisComboMet`（`crisis.js:937`）：L2 = 安抚赔偿 +（声明或查证）；L3 = 声明 + 调查 + 安抚赔偿；L4 = 监管沟通 + 整改 +（涉诉时应诉/和解）。监管类无「涉事顾客」，安抚赔偿不适用，新增分支：

- L2：`(statement || lawyerLetter || fakeSettle || fakeLitigate) && regulatorComm`
- L3：`statement && investigation && regulatorComm`
- L4：`regulatorComm && rectify && (!hasSuit || lawsuitSettle)`（与现有 L4 同式）
- 质量线沿用 `qualityLine {2:30, 3:60, 4:50}`，不新增参数（现有动作分已够：L2 声明 30 + 监管沟通 30 = 60 ≥ 30；L3 声明 30 + 调查 30 + 监管沟通 30 = 90 ≥ 60；L4 监管沟通 30 + 整改 30 = 60 ≥ 50）。
- 打假案 L2 补充：`fakeSettle` 私了成功即视为 L2 达标（快速了结路径）；`lawyerLetter` 吓退打假人（50% 种子判定）成功同样视为 L2 达标。

---

## 2. 批次污染：接 KITCHEN 台账召回

### 2.1 判定结论（本批最重要的一条定案）

**结论：需要补最小可用台账。`kitchen.js` 的 `batches` 目前只是预留字段，本批必须补最小集——只够支撑召回圈定与封存，不做厨房三期全量。**

核对依据：

- `kitchen.js:164` `batches: [] // 批次台账（三期，字段预留）`，`:184` 恢复守卫只补空数组；全仓 grep 无任何批次写入、读取、反查函数（无 `batchTrace`，无 `kitchenExpiredCount`——`crisis.js:360` 的 `crisisKitchenExpired` 读 `GAME.sel.kitchenExpiredCount`，该读口根本不存在，恒返回 0，「有过期批次未处置 ×3」的食安倍率今天是死的）。
- KITCHEN 稿 §7.1 定死：全游戏唯一批次口径为 LOT（原料到货批次）+ PROC（中央厨房加工批次）两级；CRISIS 稿 §17：召回范围只引用该台账，不另造批次概念。
- 因此「不补台账、只在危机侧编一个问题批次」是违规选项（等于另造批次概念，召回范围永远对不齐台账）；「补厨房三期全量」（采购合同、行情、供应商评级、产能、FIFO 逐单消耗）超出本批范围。
- 最小可用台账的边界（§2.2–§2.5）：字段子集 + 两处写入 + 两处读口 + 封存状态机。**不做**：采购合同与账期、行情联动、供应商评级联动、产能占用、逐单 FIFO 消耗追踪、加盟供货。

### 2.2 最小字段清单（按 KITCHEN §7.1 子集，编号格式照稿定死）

```js
// LOT 原料批次：供应商一次到货 = 一个 LOT，编号 LOT-日期-供应商码-序号
{ id, ingredient, supplier, qty, leftQty, day, qa, expiresDay, status, storeId? }
//   id: 'LOT-20261203-顺德01-001' / ingredient: 食材名 / supplier: 供应商名或码
//   qty: 到货量 / leftQty: 剩余量 / day: 到货日 / qa: 检验结论（'合格'|'不合格'|'待检'）
//   expiresDay: 保质期至（游戏日） / status: '正常'|'封存'|'销毁'|'用完'
//   storeId: 仅直采简易 LOT（无厨房覆盖的店按「门店+到货日」生成，KITCHEN §7.1 末句）
// PROC 加工批次：中央厨房一次加工 = 一个 PROC，编号 PROC-日期-厨房码-序号
{ id, lots, sku, qty, leftQty, day, expiresDay, status, deliveries }
//   lots: [LOT id...]（可多个） / sku: 半成品 SKU / qty: 产出量 / leftQty: 剩余量
//   day: 加工日 / expiresDay: 保质期至 / status: 同 LOT
//   deliveries: [{ storeId, qty, day }]（每次配送记一笔）
// 召回流水（台账内记 recall 行，KITCHEN §7.2）：
//   { day, batchId, kind:'LOT'|'PROC', stores:[], dishes:[], scrappedValue, reverseFee }
```

- 字段只增不改：老档 `batches` 为 `[]` 时照旧；新字段缺失时 `kitchenState()` 补齐缺省（与 `:184` 现有守卫同模式）。
- 台账上限：沿用 `KITCHEN_PARAMS` 既有 `incidentCap: 200` 的同量级，新增 `batchCap: 500`（只改参数，不另设清理逻辑；超限丢最旧已用完批次，封存/在途批次永不滚动掉）。

### 2.3 最小写入点（只挂既有流程，不新建采购流程）

1. **配送结算点**：`kitchenDayTick` 内既有配送结算 / `usage` 对账处（以 `kitchen.js` 现有 `usage: [{day, kitchenId, demand, output, waste, capacity}]` 与 `routes` 为准，开发组落点时以现状字段为准）：每厨房每日每 SKU 生成一个 PROC（当日该厨房该 SKU 的加工批）；LOT 按当日领用原料量从在库 LOT 先进先出扣减 `leftQty`（只记量，不逐单）；PROC 的 `deliveries` 按当日实际配送记 `{storeId, qty, day}`。当日无配送不生成（台账不凭空造批次）。
2. **门店直采简易 LOT**：无厨房覆盖的店按 KITCHEN §7.1「门店 + 到货日」生成简易 LOT 入同一台账（不留账外食材）。写入点挂门店自采既有结算处；无自采结算可读时，简易 LOT 只在该店首次出现批次污染苗头时按当日补记一条（生成时即定性，种子确定性，不追溯历史）。
3. **老档**：读入后台账从空开始，只记读档日之后的新批次，不追溯造历史（与 CRISIS §14 同口径）。`kitchenRestore()` 只对齐日推进基线，不重放历史（现成）。
4. **不做**：采购合同写入、行情价写入、供应商评级联动、产能占用联动、逐单 FIFO 消耗到菜品销量（消耗只记到「配送到店量」一级；已售出量按门店当日销量占比现算，不逐单追踪）。

### 2.4 读口与触发源（危机侧只读台账，不自造批次）

`kitchen.js` 新增注册到 `GAME.sel`（在 `:675` 现有 `kitchenInstall` 注册处续加）：

| 读口 | 契约 |
|---|---|
| `kitchenBatchTrace(batchId)` | 双向追溯（KITCHEN §7.1 `batchTrace`）：入参 LOT id 或 PROC id，返回 `{ lots:[], procs:[], stores:[{storeId, qty}], dishes:[] }`。LOT → 含该 LOT 的全部 PROC → 配送门店 → 菜（PROC.sku → dishes 菜品映射，读 dishes 菜单半成品段 / 配方 `pre` 标记；映射缺失时圈定到门店级，菜品栏写「该批半成品涉及菜品」，不编菜名）。PROC → 反查其 LOT 集合 → 同上 |
| `kitchenExpiredCount(storeId)` | 返回该店临期 / 过期未处置批次数。**把一期留白的食安 ×3 倍率真正接通**（`crisisKitchenExpired` 的守卫口今天恒为 0） |
| `kitchenBadBatch()` | 返回检验不合格未处置的 LOT / PROC（供危机触发源读；无则返回 `[]`） |

- **批次污染触发源**（CRISIS §3.1）：`kitchenBadBatch()` 非空（qa 抽检不合格或供应商通报，结论以台账 `qa` 字段为准）→ `crisisDayStep` 按「日 + 批次 id」种子判定是否亮苗头（`kind='食安'`，`sub='批次污染'`，`sourceRef=批次 id`，苗头挂 XRISK 食安类）。同一 LOT 只成案一次（已有同 `sourceRef` 进行中案，或 30 天内已结案同批次案，不再触发）。
- 批次污染案的苗头期预防动作：`batchDispose`（处理临期批次，`CRISIS_ACTIONS` 现成）与 qa 封存（§2.5）——苗头期封存即消解。

### 2.5 封存状态机与召回圈定（KITCHEN §7.2 / §7.3 原文执行）

- **qa 一键封存**：`kitchen.js` 新增写口（在现有 mut 注册处续加，如无 `GAME.mut.kitchen` 则新建，仅含本批三个写口）：`sealBatch(batchId)` / `unsealBatch(batchId)` / `destroyBatch(batchId)`。封存后该批次立即停配、门店停用（在店库存冻结、相关菜品按缺料口径处理，缺货成因记 `cause:'批次封存'`，KITCHEN §8.2 现成）；**供应链中心无权解封**，只能由 qa 复检后解封或销毁（KITCHEN §7.3 原文）。封存后该批次不再产生新的配送 / 消耗。
- **危机侧封存动作**：`CRISIS_ACTIONS` 新增 `batchSeal`（质量安全中心，cost ¥0，quality 25，heat −15）与 `batchRecall`（质量安全中心，cost 按召回损失现算，quality 30，heat −10）。`batchSeal` 调 `GAME.mut.kitchen.sealBatch`；供应链侧调用解封返回失败（验收 R5 断言）。
- **召回圈定**（KITCHEN §7.2 原文）：某 LOT 检出问题 → 范围 = 含该 LOT 的全部 PROC 中**尚未用完**的部分 + 已配送未售出的门店库存；已售出部分按门店与日期生成「涉事门店清单」，供 CRISIS 处置（致歉 / 赔付 / 公关）引用，金额按已售份数算。圈定结果必须与 `kitchenBatchTrace` 返回一致（验收 R5 逐项对）。
- **召回损失**：报废批值 + 逆向物流费（批值 × 8%，`KITCHEN_PARAMS` 新增 `batchRecallReverseRate: 0.08`，只定在厨房侧一处，危机侧不重定）。走 `GAME.mut.money.spend` 并在台账记 `recall` 流水（§2.2）。报废批值 = 剩余量 × 单价（读 `sel.kitchenSemiCostRate` 或行情价等厨房侧现有成本口径，开发组落点时以 `kitchen.js` 现状为准，不另造计价公式）。供应商责任批次可向供应商索赔（合同有约定时按批值 100% 追偿，走谈判事件，不自动到账——KITCHEN §7.2 原文；本批只记索赔意向，不自动到账）。
- **第三方检测定性**（CRISIS §6.4）：`thirdTest` 对批次污染案：检出（`case.testResult` 种子预定，生成时定性）→ 整批召回 + qa 一键封存涉事 LOT / PROC（封存动作须跟进，否则不止升）；未检出 → 最强澄清证据（heat −30，现有实现），且该批次 `qa` 结论回写 `'合格'`（解封仍由 qa 点，不自动解）。**检出结果必须公开**（隐瞒被查 = 直接 4 级 + 信用严重记录，稿 §6.4 原文；实现：检出后未在当日发声明或封存，次日日界直接升 4 级）。
- **召回处置止升达标线**（批次污染案，`kind='食安'`，`sub='批次污染'`，在 `crisisComboMet` 内新增 sub 分支）：
  - L2：`batchSealed`（已封存）或（`statement` + `thirdTest` 已做）；
  - L3：`statement && investigation && batchSealed && recallDone`（`c.batchSealed` / `c.recallDone` 为 case 新增标记位，老档缺字段时补 `false`）；
  - L4：沿用现有 L4 组合（监管沟通 + 整改 + 涉诉时应诉/和解）+ 召回已完成（`recallDone`）。
  - 质量线沿用 `qualityLine`（L2 30 / L3 60 / L4 50）：封存 25 + 召回 30 + 声明 30 已够 L3 线。
- 批次污染案 4 级结案罚款走食安量级 ¥2–10 万（§1.4 表），与召回损失分开记（罚款走 money 罚款事件，召回损失走台账 recall 流水，不混同）。

---

## 3. 参数集中表（全部可调常量，只改参数不动函数）

### 3.1 CRISIS §13 对应行（现值复述，开发时核对，不改值除非注明）

| 参数 | 现值（`crisis.js` 内） | 本批动作 |
|---|---|---|
| `maxActive` / `majorGapDays` / `minorWindowDays` / `minorMaxInWindow` | 2 / 60 天 / 30 天 / 2 次 | 不动，监管与批次共用 |
| `omenWindowDays` / `windowL2` / `windowL3` / `officialMinDays` / `officialMaxDays` | 5 / 2 / 1 / 7 / 15 天 | 不动，监管与批次沿用 |
| `protectOmenOnlyUntil` / `protectLevel2Until` / `readGraceDays` | 243 / 250 / 7 天 | 不动 |
| `heatMax` / `heatDailyRise` | 100 / 4 | 不动 |
| `baseWeight` 食安 / 投诉发酵 / 劳资 | 0.03 / 0.20 / 0.20 | 不动 |
| `healthMult` / `qaFailMult` / `expiredBatchMult` | [85:0.2, 65:1, 50:3, 0:6] / 2 / 3 | 不动（`expiredBatchMult` 本批首次真正接通，见 §2.4） |
| `fineRange` 食安 / 劳资 / 投诉发酵 | [20000,100000] / [5000,30000] / [5000,30000] | 不动；监管另设 `fineRangeReg`（§3.2） |
| `impulse` 食安 / 投诉发酵 / 劳资 / 抹黑 | 见 `crisis.js` 约 100–130 行 | 不动；监管新增一行（§3.2） |
| `qualityLine` | {2:30, 3:60, 4:50} | 不动 |
| `shareShockL3` / `shareShockL4` | −4% / −9% | 不动（仍占位，见 §5） |
| `bankCrisisSurchargeBp` | 50bp | 不动（v2.3 已接银行报价加点，本批不动银行侧） |
| `smear*`（抹黑反制全套） | 见 `crisis.js` 约 145–160 行 | 不动 |

### 3.2 本批新增行（全部集中在 `CRISIS_PARAMS` / `KITCHEN_PARAMS`，只改参数不动函数）

| 参数 | 定案值 | 依据 / 说明 |
|---|---|---|
| `baseWeight['监管']` | 0.01（单店单日） | 新增；市监日常抽查低频基线 |
| `regPublicMult` | 3 | CRISIS §4.1「有公示中食安记录 → 市监权重 ×3」 |
| `regTaxDMult` | 2 | CRISIS §4.1「纳税 D 级 → ×2」 |
| `regFoodL3Mult` | 3 | CRISIS §3.3「食安类危机升到 3 级」→ 市监权重 ×3（30 天内） |
| `regComplaintThreshold` | 3 起 | 环保 / 打假投诉攒够阈值（7 天内未处理）；与 `hygieneComplaintCount`=3 同口径 |
| `regComplaintWindowDays` | 7 天 | 同上 |
| `regFakeSettleYearLimit` | 3 次 | CRISIS §6.2「一年内私了 ≥3 次，打假人权重 ×2」 |
| `regFakeSettleWeightMult` | 2 | 同上 |
| `fakeLetterDropRate` | 0.5 | CRISIS §6.2「律师函 50% 概率撤索赔」（种子判定） |
| `fakeLitigateWinRate` | 0.5 | 本批新增：打假应诉胜率（种子判定，按 case id 定；稿未给胜率，与律师函同概率口径取 0.5） |
| `fineRangeReg` | `{ '市监突击检查':[20000,100000], '消防检查':[5000,30000], '环保油烟':[5000,30000] }` | CRISIS §13 罚款量级（打假不走罚款，走 `fakeClaimRange`） |
| `fakeClaimRange` | [10000, 30000] | CRISIS §13「职业打假索赔小额批量 ¥1–3 万/轮」（种子定额） |
| `impulse['监管']` | `l2:{office:-1,student:-2,family:-3,tourist:-2}, l3:{office:-2,student:-3,family:-5,tourist:-3}, linked:0` | 本批新增行（§1.6 定案值） |
| `creditPublicLevel` | `{ '食品安全处罚':'严重', '用工处罚':'一般', '消防/安全处罚':'一般', '环保处罚':'一般', '广告处罚':'一般', '经营异常':'一般' }` | CREDIT §5.2 公示期映射（严重 180 天 / 一般 90 天）；实现为 `crisisFileCreditRecord` 内查表，不另设函数 |
| `batchRecallReverseRate`（厨房侧） | 0.08 | KITCHEN §7.2「逆向物流费 = 批值 × 8%」；只定在 `KITCHEN_PARAMS` 一处 |
| `batchCap`（厨房侧） | 500 | 台账上限（超限丢最旧已用完批次，封存 / 在途批次永不滚动） |

---

## 4. 验收剧本（测试组能直接跑的 e2e 描述）

通用前置：fixture 存档 day ≥ 244（保护期外，否则梯度断言不生效）；快进与逐日推进结果一致；每条剧本跑两遍（种子确定性 R6）。

- **R1 市监突击 → 处罚落账 → credit 读数变化**：fixture：`creditAddPublic('食品安全处罚', …)` 造一条公示中食安记录（或纳税等级置 D）。推进：市监苗头在 XRISK 法律类亮起（带涉事门店与直达入口）。不处置 → 升 2 级 → 升 3 级 → 升 4 级 → 结案。断言：① 罚款已从 money 扣款，金额 ∈ [20000, 100000] 且等于 `crisisSeedRand(0,'fine|'+caseId)` 的定额；② `GAME.sel.creditPublicActive()` 含新条（kind `食品安全处罚`，status `公示中`，`publicUntil = 结案日 + 180`）；③ `GAME.sel.creditTier()`：首条公示 → 1 档；④ ledger 有对应 `CR` 条目（cat `公共`，level `严重`）；⑤ 信用报告公共信息区可见该条。
- **R2 打假私了分支**：打假苗头 → 法务工作台点「打假人私了」（¥2 万扣款）→ 案件止升结案。断言：① 信用不落账（`creditPublicActive` 无新增，`creditTier` 不变）；② `crisis.log` 留「被打假成功」痕；③ `counters.fakeSettleDays` 记 1 次；④ 一年内私了累计 3 次后，新打假苗头权重 ×2（种子判定下苗头出现概率可复算）。
- **R3 打假应诉分支**：打假苗头 → 点「打假人应诉」（¥2 万扣款，`litigateUntil = day+7`）→ 7 天内案件不升级。期满按种子判定：胜 → `feedAdd` 公示澄清，免索赔，`creditPublicActive` 无新增；败 → 索赔定额 ∈ [10000, 30000] 扣款 + 落账（kind `广告处罚`，`一般`，90 天），`creditTier` 按条数变化。胜/败两种子各跑一遍（换 fixture 的 case id）。
- **R4 消防 / 环保罚款量级**：消防案与环保案各跑一遍到 4 级结案。断言：罚款 ∈ [5000, 30000]；kind 分别为 `消防/安全处罚` / `环保处罚`；公示期均为 90 天；`creditTier` 按条数变化（第二条公示 → 2 档）。
- **R5 批次剧本**：台账预置 LOT-A（`qa:'不合格'`，含 PROC-P，配送到店 S1、S2，未配送 S3）→ 推进：批次污染苗头亮起（`kind='食安'`，`sub='批次污染'`，`sourceRef=LOT-A`，XRISK 食安类）。点「第三方检测」→ 检出 → 点「封存批次」（qa）：断言 ① `kitchenBatchTrace(LOT-A)` 返回的门店清单 = {S1, S2}，菜品与 PROC-P 的 sku 映射一致，S3 不在清单；② 封存后 LOT-A / PROC-P 的 `status='封存'`，在店库存冻结，相关菜品按缺料口径处理（`cause:'批次封存'`）；③ 供应链侧调解封返回失败（无权限）；④ 点「发起召回」→ 召回处置止升（L3 达标线含封存 + 召回）；⑤ 召回损失 = 报废批值 × 1.08 进 money 总账，台账有 `recall` 流水；⑥ 召回后涉事菜停售、未涉事店不受影响。另跑「未检出」分支：heat −30，批次 `qa` 回写 `'合格'`，不自动解封。
- **R6 种子确定性**：同一 fixture 存档推进 N 天，两次运行的 omen / case id、罚款额、落账条目、`creditTier` 读数逐项相等（判定用「日 + 事件 id」种子；`testResult` / `finding` / 打假胜负 / 律师函撤索赔均生成时定性，存档读回结论一致）。
- **R7 梯度联动与回落**：90 天内两条监管处罚 → `creditTier` = 2；公示期满（+90/+180 天）后可申请修复（结案扣款时已记义务已履行），修复通过后按 `creditRecomputeTier` 观察期规则回落（2 档结清后 30 天观察 → 1 档 → 0；3 档 60 天）。修复线：法务发起修复申请 → 审核 10 天 → 记录转「已修复」，使用方读数恢复；修复后 90 天内再犯同类 → 公示期翻倍。
- **R8 save.js 与老档**：v2.4 导出的 `twin_save_v1`（含进行中危机与空台账）读入 v2.5：① 进行中危机窗口按剩余天数恢复（`crisisRestore` 现成），不立即判到期；② 台账 `batches` 缺字段补 `[]`，不报错；③ 版本显示 v2.5，手动保存 toast 为 `· v2.5`；④ `TWIN_SAVE_FORMAT` 仍为 1，旧档可读；⑤ 恢复后逐域数值与恢复前一致（按 §6 守卫清单逐项核对）。

---

## 5. 明确不动清单（本批不碰，违者打回）

| 不动项 | 原因 / 现状 |
|---|---|
| 股价冲击（`crisisApplyShareShock`） | 无资本事件口（`GAME.mut.capital.marketEvent` 不存在，见 `crisis-interface-check-2026-12-11.md` 第 2 条；只有 `capital.js:396` 内部 `finShock` 机制与幅度表 `CAP_PARAMS.shockBands`），且公司当前未上市，走不到这条。**本批仍占位**（`shareShockPending=true`，幅度参数不动） |
| 估值报告「风险提示」段落 | `finance/valuation-report.js` 的 `valReportHTML` 只有 KPI / DCF / 可比公司 / 敏感性矩阵 / 调整事项 /「核心假设」「完整性检查」「估值局限」，无「风险提示」段落（核对文档第 3 条）。`crisisMajorRecent()` 只读函数已备好（`crisis.js` 约 800 行），接段落是估值侧的事，不在本批 |
| 银行报价加点 | v2.3 已接（`bankCrisisSurchargeBp: 50bp`，重大危机进行中新增借款报价 +50bp，平息即解除）。本批不改银行侧任何公式；`bank.js` 不读危机状态以外的任何新字段 |
| 抹黑全线 | v2.3 已做完（水军/谣言 + 查证 + 反制索赔 + 对手反噬），本批不动 |
| 舆情全量、转机正向传播、危机复盘页 | CRISIS §15 三期范围 |
| 厨房三期全量 | 采购合同与账期、行情联动、供应商评级联动、产能占用、逐单 FIFO、加盟供货（KITCHEN §7 以外各节） |
| 加盟转入路径（CRISIS §3.7） | FRANCHISE 稿 §8 自定，本稿只接「升级为全网舆情 / 监管介入」后的转入条件，不动 |
| 成都公交覆盖薄 | OSM 数据现状（目前只有 30 条线），本批不动（v2.3/v2.4 已知问题原样保留） |
| RUN-13（云存档浏览器段在可直连环境复跑） | 不在本批 |
| 底图 | 保持纯离线全国图（`china.pmtiles` 自托管），不接高德（密钥即便注册了也不启用） |
| public 记录自动到期流转 | 无自动到期流转：公示期满记录仍为「公示中」，梯度不自动回落，须经修复线流转（申请 → 审核 10 天 → 已修复），留待后续版本 |
| SIM V2、3.85% 存量经营贷、`TWIN_SAVE_FORMAT`（仍为 1）、存档键 `twin_save_v1` | 一律不动 |

---

## 6. save.js 入 BLOCKS 的范围确认

### 6.1 要改的两处字串（`sandbox/save.js`，先改 sandbox，再同步镜像，再拼版）

| 位置 | 现值 | 改为 |
|---|---|---|
| `save.js:92` | `var TWIN_GAME_VERSION = 'v1.8';` | `'v2.5'` |
| `save.js:826` | `toastMsg('✔ 进度已保存：' + fmtDate(r.day) + ' · v1.8')` | `'· v2.5'` |

- 顺序约束（v2.4 教训）：字串必须在入 BLOCKS **之前**改到 v2.5，否则拼版会把 twin.html 的版本显示从 v2.4 打回 v1.8。`buildSavePayload` 的 `gameVersion`（`:234`）读 `TWIN_GAME_VERSION` 变量，改一处即全改。
- 核对项（不擅自改）：`:20` 注释示例 `gameVersion: 'v1.1'` 是否随 bump 更新——以集成组核对为准（若为历史示例则不动）。
- 镜像同步（AGENTS.md v1.8 教训）：`build-twin.mjs` 读的是 twin 仓库内 `sandbox/` 镜像，不是 `~/workspace/game-dev/sandbox/`。改完 sandbox 后须先同步到 `twin-repo/sandbox/save.js` 再拼版，否则构建静默报「已是最新」。

### 6.2 BLOCKS 接入（`twin-repo/scripts/build-twin.mjs`）

- 现状：BLOCKS 表无 save.js 条目；twin.html 现存档段的边界标记须由集成组核对后落定（citystats 条目的 end 标记为 `/* ================= twin 本地存档 v1.0`，即存档段起点附近——**不得只插标记**：v1.9 教训，前一区块的 end 标记就是后一区块的 start 标记，必须同步改前一区块的 end，否则 build 会把新标记当旧块内容抹掉）。
- 接入后验证：`node scripts/build-twin.mjs --check` 通过；浏览器实测手动保存 toast 显示 `· v2.5`，且旧档可读（验收 R8）。

### 6.3 老档读数守卫清单（`sandbox/save.js`，供测试组逐项核对）

恢复函数 `twinSaveRestoreGame`（约 430–545 行）分段守卫——各处均有「现数回退守卫」，旧档仍能正确恢复：

| 行 | 段 | 守卫行为 |
|---|---|---|
| ~440 | ② 标量 | `_saveApplyScalar` 只覆盖现存标量字段，不整块替换 |
| 447–451 | ②a stores | `byCity` 缺失时按门店表重建补齐（v2.4）；快照缺失时现数兜底 |
| 453 | ②b delivery | 整体克隆 + `delivRestore()`（骑手重建待命，进行中订单重挂）；旧档无 delivery 保持懒种子，不造订单 |
| 459–460 | ②c credit | 整体克隆 + `creditRestore()`（对齐巡查基线 + 7 天读档宽限）；旧档无 credit 保持懒种子，不编造历史 |
| 465 | ②d bank | 整体克隆，无专用 restore，`bankStateData()` 访问时逐字段补齐缺省 |
| 469 | ②e rivals | 整体克隆 + `rivalSyncBIZ()` 回写动态字段；压力缓存不调则下次日推进重算 |
| 475 | ②f customers | 整体克隆，无 restore 回调，`custState()` 访问时补齐缺失字段；旧档无 customers 不造历史投诉 |
| 481 | ②g dishes | 整体克隆 + `dishRestore()` 补齐缺失字段 |
| 487 | ②h capital | 整体克隆 + `capRestore()`（清行情缓存，按 T+1 重对齐可卖股数） |
| 493 | ②i valuation | 整体克隆 + `valRestore()`（清日采集累加器与去重位） |
| 498 / 501 | ②j evlog / sim2 | 整体克隆；旧档缺失保持懒种子 |
| 506 | ②k kitchen | 整体克隆 + `kitchenRestore()`（补齐字段 + 日推进基线对齐到今天，不重放历史） |
| 509 | ②k crisis | 整体克隆 + `crisisRestore()`（窗口按剩余天数恢复，见 §1.1） |
| 512–524 | ②k acquire / franchise / platforms / member / brands | 整体克隆 + 各自 `*Restore()`（只补齐缺失字段 + 对齐日基线） |
| 529 | ②k-2 immersion | 整体克隆 + `immRestore()`（进行中事项改回排队、过期结算一次） |
| 533–543 | ③ twin 快照 | `payload.twin` 缺失 / 损坏时 `_saveTwinFromGame(g)` 从 game 现场拼 twin 形，`partial=true` 标记，不丢档 |

---

## 7. 口径冲突与裁决记录

### 7.1 已定案（系统组按授权直接定，不必上报；开发组照此执行）

1. **v2.3 处罚落账不进梯度**：`crisisFileCreditRecord` 的 ledger-only 实现与 CRISIS §7.2「落一笔公共记录」字面不符，且梯度只读 `st.public`。定案：`credit.js` 暴露 `addPublic`（注册一行，不改公式），危机侧改调 `addPublic`；现有三类一并切换；老档不追溯。
2. **落账 kind 名统一为 CREDIT §5.1 表述**：`食安处罚` → `食品安全处罚`；新增 `环保处罚` / `广告处罚`（CREDIT §5.1 无此二 kind，kind 为展示字段且梯度只数条数，新增安全）。消防沿用 CREDIT §5.1 已有的 `消防/安全处罚`。
3. **公示等级**：食安类处罚 `严重`（180 天），其余监管处罚 `一般`（90 天）。梯度只数条数，不认 level，故单条严重公示仍只进 1 档。
4. **打假应诉胜率 0.5**：稿未给胜率，与律师函 50% 撤索赔同口径取 0.5（新增参数 `fakeLitigateWinRate`）。
5. **监管口碑冲击行**：CRISIS §7.1 无监管行，本批新增 l2/l3 行（§1.6 定案值），连带 0。
6. **批次台账判定**：必须补最小可用台账（§2.1）；写入只挂既有配送结算 + 门店直采简易 LOT；不做厨房三期全量。
7. **CREDIT §5.2 公示外溢行本批不单独实现**：与 CRISIS §7.1 L3 行重叠，另落即双算；留待信用侧统一实现。

### 7.2 需 parent 裁决（各给推荐值，请 parent 拍板）

1. **读档宽限内监管处罚的梯度语义不一致**：`creditRecord` 的宽限规则是「宽限内负面事实永不进梯度」（`_neverTier`），但 `creditAddPublic` 生成的 `public` 记录没有 `_noTier` 标记，`creditComputeTier` 计数 `st.public` 时不过滤——读档宽限内（已过保护期）产生的监管处罚，宽限期满后仍会计入梯度，与 ledger 侧「永不进梯度」不一致。推荐 **(a) 本批只暴露 `addPublic`，该边角列为已知缺口，验收避开宽限期（读档后 7 天内不跑梯度断言）**；备选 (b) 本批顺带给 `public` 记录加 `_noTier` 标记并在 `creditComputeTier` 内过滤（要改 `credit.js` 两个函数，超出「只改参数不动函数」的监管范围，但改动小）。请 parent 选 (a) 或 (b)。
2. **消防「验收临近」读口**：`proj.js` / `expand.js` 的验收字段名未在本规格中锁定（需开发组拼接时核对现状字段）。若验收字段不存在或不可读，消防触发源退化为纯基线 + 食安 3 级后联动（§1.2）。请 parent 确认该退化方案可接受，或指定验收字段的核对责任人。
3. **环保 / 打假投诉 kind 的产生点**：现行投诉生成器不产生 `油烟` / `噪音` / `宣传` 类 kind，开发组须在投诉生成处补产生条件（§1.2 前置条件）。该改动在 `customers.js` 投诉生成侧，不在危机文件内——请 parent 确认该跨文件改动纳入 v2.5（否则环保/打假苗头永不亮，R4/R5 无法跑通）。

---

## 8. 开发组工作清单（文件级，只做这些，不碰别的）

| 文件 | 改动 |
|---|---|
| `sandbox/crisis/crisis.js` | ① `CRISIS_PARAMS` 加 §3.2 新增行；② `CRISIS_KINDS_ALL` 加 `'监管'`；③ `CRISIS_XRISK_CAT` / `CRISIS_DEPT` 加监管映射；④ `CRISIS_CREDIT_KIND` 改名统一 + 监管四 sub 映射；⑤ `CRISIS_ACTIONS` 启用 `fakeSettle` / `fakeLitigate`（去「二期启用」标注），新增 `batchSeal` / `batchRecall`；⑥ `crisisSignalWeights` 加 `'监管'` 一路；⑦ `crisisSignalAlive` 加监管分支；⑧ `crisisDayStep` 加监管苗头分支 + 批次污染触发分支（读 `kitchenBadBatch()`）；⑨ `crisisComboMet` 加监管分支 + 批次污染 sub 分支；⑩ `crisisFineAmount` 读 `fineRangeReg` / `fakeClaimRange`；⑪ `crisisFileCreditRecord` 改调 `addPublic` 并查 `creditPublicLevel` 表；⑫ `findings` 加 `'监管'` 行；⑬ case 标记位 `batchSealed` / `recallDone` / `litigateUntil`，老档缺字段补缺省；⑭ `counters.fakeSettleDays` 数组 |
| `sandbox/kitchen/kitchen.js` | ① `KITCHEN_PARAMS` 加 `batchRecallReverseRate: 0.08`、`batchCap: 500`；② `batches` 写入点（配送结算 + 直采简易 LOT，§2.3）；③ 新增 `kitchenBatchTrace` / `kitchenExpiredCount` / `kitchenBadBatch` 并注册到 `GAME.sel`；④ 新增 `sealBatch` / `unsealBatch` / `destroyBatch` 写口（`GAME.mut.kitchen`，供应链无权解封）；⑤ 封存联动：相关菜品按缺料口径处理（`cause:'批次封存'`） |
| `sandbox/credit/credit.js` | 仅一处：`creditInstall()` 的 `GAME.mut.credit` 注册 `addPublic`（`creditAddPublic` 已实现，:346）。不改梯度公式、公示期表、修复流程 |
| `sandbox/customer/customers.js` | 补两类投诉 kind 的产生条件（油烟 / 噪音、宣传不符），见 §1.2 前置条件（待 §7.2 第 3 项裁决确认后执行） |
| `sandbox/save.js` + 镜像 + `build-twin.mjs` | §6：两处字串改 v2.5 → 同步 `twin-repo/sandbox/` 镜像 → BLOCKS 加 save.js 条目（边界标记核对后落定）→ `--check` 验证 |
| 不碰 | `twin.html`（集成组拼版时才动）、`store.js`、`capital/*`、`finance/*`、`bank/*`、SIM、手机游戏仓库 |

---

## 附：文案红线（交付前必过，`game_ui_copy_audit`）

- 界面只写游戏世界里的事：哪家店出了什么事、还剩几天、要花多少钱、谁在处理。不出现权重、系数、质量分、级别判定逻辑等实现表述（「热度」只许作新闻语境词出现在动态文案里，不得写成数值条）。
- 副标题、面包屑、空态文案逐条复查，不写功能清单式副标题；新增的监管与批次入口文案同样逐条过。
