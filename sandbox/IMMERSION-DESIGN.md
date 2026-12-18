# twin 桌面游戏 v1.6「沉浸感 15 项」设计稿（IMMERSION-DESIGN.md）

- 版本：v1.6（桌面 twin 独立线；手机 V23 封存不动）
- 来源：用户 2026-12-05 亲自定先做审计表②沉浸感 15 项（`team-prep/PROGRESS-INTERACTION-AUDIT.md` 表②修订版，C 组草稿 + B 组浏览器实测加权）；本稿以任务书所列 15 项为准，逐项覆盖。
- 范围：只做沉浸感 15 项。审计里的 6 个死按钮与资本买入断链（银证转账）**不在本轮**，本稿不写。
- 原则：只写设计稿，不改任何游戏代码，不碰 `twin.html`。所有新逻辑集中进一个新模块 `sandbox/immersion.js`；现有系统只读、只调现成函数，不改其数值口径。
- 存档：`format` 恒为 1；新增域 `GAME.state.immersion` 随 `buildSavePayload()` 整体克隆自动进 `twin_save_v1`，不另开存档版本。旧档缺该域时 `immersion.js` 懒种子补齐，不造历史。

## 0. 口径总表（先读这张表，再读各条）

| 口径 | 推荐值 / 复用点 | 出处 |
|---|---|---|
| 口碑冲击唯一入口 | 只走 `CUST.addImpulse(storeId, seg, delta, lagDays, kind)` / `custAddImpulse`，不直接改 `rep` | `customer/customers.js`，CUSTOMER-DESIGN §4.4 |
| 价格战系数 | 不跟降 0.88；跟降一档回到 0.96；促销烧钱 ¥3,000–6,000/日，7–14 天 | `competition/rivals.js`：`RIVAL_PROMO_BASE=0.88`、`RIVAL_PROMO_CAP=0.96`、`RIVAL_PROMO_BURN_MIN/MAX`、`RIVAL_PROMO_MIN/MAX_DAYS`；实测已验证 |
| 发薪唯一入口 | 只走 `SIM.disbursePayroll()`（单据 `PAY-<ym>`，同月去重；现金不足只生成欠薪单 `ARR-<ym>`，不扣款） | `sim.js` `disbursePayroll`；发薪日为 `(day % 30) === 1`，当日 9:00 另有 `payday` 事件调同一函数 |
| 经营贷唯一入口 | 只走 `GAME.mut.money.borrowOp385`，利率 3.85%（`OP385_RATE`），按日计息 | `store.js` `mut.money.borrowOp385` / `accrueOp385Interest` |
| 资金唯一出口 | 所有扣钱只走 `GAME.mut.money.spend(amount, why, opts)`（内部经 `LEDGER.post` 落总账；现金不足返回 `false`，不记账） | `store.js` `mut.money`；`ledger.js` `LEDGER.post` |
| 补券 | ¥15–30，默认 ¥20；只走 `custHandleComplaint(id, 'coupon', amt)`（内部扣款 + `replied` 行回补） | `customer/customers.js`：`CUST_COUPON_MIN/MAX/DEFAULT` |
| 危机窗 | 苗头 5 天 / L2 2 天 / L3 1 天；质量线 L2 30 / L3 60 / L4 50；安抚 ¥1,000/人（最多 5 人）；声明 ¥0、媒体沟通会 ¥5 万、律师函 ¥1 万、内部调查 ¥2 万、第三方检测 ¥3.5 万 | `crisis/crisis.js` `CRISIS_PARAMS`、`CRISIS_ACTIONS`；处置只走 `crisisAct(targetId, actId, opts)` |
| 离职意愿 | `computeIntent(e)`；≥75 当日 `lifeAttrition()` 最多 2 人真离职；≥60 为「动摇」线 | `life.js` `computeIntent` / `lifeAttrition` |
| 配送异常 | 超时赔 ¥10 券、损坏赔 ¥5；骑手评分扣 0.1（迟到）/ 0.2（取消）/ 0.5（丢失）；改派只走 `delivReassignOrder(id)`；异常只走 `delivAnomalyHandle(id, type, opts)` | `delivery.js` `_delivAnomaly` / `delivAnomalyHandle` |
| 审批 | 批/驳只走 `apprAct(id, action, opinion)`；执行付款只走 `execAppr(id)`；驳回意见必填（现有校验） | `appr.js` |
| 天气 | `SIM.weatherFactor(day)`：晴 1.0 / 多云 0.92 / 雨 0.85 / 大雨 0.72；晨报只读不改 | `sim.js` |
| 估值 | 只读 `valLatestSummary()`（最新报告 `midC` 中值）；负净资产、无报告时显示「暂无估值报告」，不自造数字 | `finance/valuation.js` |
| 头像 | 一律经 `portraitImg(person, px)` / `portraitPid` 现查，存档只落 `pid` 数字，绝不落图片路径/base64 | `portraits.js`（211 张，EMP.id 即 pid；店长 pid 204–211） |
| 界面文案红线 | 只写游戏世界里的事。架构术语（三层架构、GOAP、Utility AI、决策引擎、规则引擎、状态机、LLM）与系统实现解说一律不得进界面文案；副标题/面包屑/空态不写功能清单（「模型口径」「内部模型」「指挥中心」「工作台皮肤」等同类词同样禁入）。代码注释不受此限。交付前按 `game_ui_copy_audit` 逐条看副标题/面包屑/空态，不只 grep 关键词。 | 用户 2026-12-02 / 2026-12-03 长期规则；`game-dev/AGENTS.md` |

## 1. 统一机制：「当面递事」事件队列（IMMERSION QUEUE）

15 项里除常驻显示（#7 声望顶栏）与玩家主动触发（#4 进店视察、#15 周例会入口）外，其余 12 项全部走同一队列。**不另起第二套弹窗管线。**

### 1.1 队列形态

- 落点：`GAME.state.immersion.queue`（数组，元素见下）；另 `GAME.state.immersion.current`（当前正弹的事项 id 或 `null`）、`immersion.doneLog`（已处理记录，上限 100 条，超限裁最旧）、`immersion.lastMorningDay`（晨报已弹日）、`immersion.prestige`（见 §2）。
- 事项结构：`{ id:'IMM-<day>-<seq>', kind:'morning|ask|crisis|letter|rival|delivery|supplier|complaint|pay|payroll|meeting|...', title, speaker:{name, pid, role}, body, options:[{id, label, hint}], payload:{...源事件引用...}, priority, createdDay, dueDay, snoozedUntil, status:'queued|showing|done|snoozed|expired' }`。
- 入队方：各源系统**不直接弹**，只调 `immEnqueue(item)`（`immersion.js` 唯一入口）。入队时做三件事：① 同源去重（同 `sourceKey` 未处理事项已存在则不重复入队，只更新 `payload`）；② 校验 `payload` 引用的源对象仍存在（危机已结案、投诉已处理、订单已签收则丢弃）；③ 写 `EVLOG.record`（Tier A，`kind:'immersion.enqueue'`）。
- 出队：同一时刻只弹一件事。当前无弹窗时按优先级取队首弹；玩家选了一个选项 → 执行该选项的真实后果（§各条）→ 事项进 `doneLog` → 弹下一件。队列为空时不弹。
- 优先级（高→低，推荐值）：危机急报（剩余 ≤1 天）> 发薪日仪式 > 配送异常 > 员工离职求谈 > 危机急报（剩余 >1 天）> 对手出招 > 供应商谈价 > 顾客投诉信 > 员工请示（现金告急/断供）> 员工请示（一般）> 对手与媒体来信 > 秘书晨报（晨报只在开局无更高优先级事项时弹；若有急事排队，晨报排到急事之后、当天仍弹）。
- 稍后处理：每件事项都有「稍后再说」按钮（晨报、来信、一般请示可稍后；危机急报、发薪、离职求谈**不可无限稍后**——见各条过期规则）。「稍后」= `status='snoozed'`，退回队尾，当天游戏内 4 小时后（`min +240`）或下次日界重新排队；**不丢**。玩家也可从顶栏铃铛/「待办」入口主动打开队列清单，逐件处理。
- 过期：带 `dueDay` 的事项过期未处理不静默消失，按各条写明的过期后果结算（例如危机按原系统自然升级、离职员工按 `lifeAttrition` 走、投诉按 `custDayTick` 的 `badReview` 升级），并在 `doneLog` 记 `expired` + 一条 `feed` 回音。无 `dueDay` 的事项（晨报除外）保留 7 天，7 天后过期。
- 存档：队列随 `GAME.state.immersion` 整体进档；读档时 `immersionRestore()`：`showing` 的改回 `queued`（不出现读档即弹一半的状态），已过期的按过期规则结算一次。

### 1.2 与 toast / feed 的关系（不要重蹈 v1.5.2 的覆辙）

- v1.5.2 已修：事件推送 toast 压住面板（修法：面板开着时推送顺延/跳过）。本轮沿用同一原则，升级为一条硬规则：**递事弹窗打开期间，`toastMsg` 一律不直接渲染**，改为进 `immersion.toastBuffer`（上限 5 条，超限只留最新的 5 条并记一条「另有 N 条消息」）；弹窗关闭后 1 秒内按序吐出缓冲的 toast；弹窗期间新产生的 `SIM.say` → `feedAdd` 照常写 `feed`（feed 是列表，不遮挡，不拦）。
- 实现落点（只列，不改）：`immersion.js` 提供 `immToastGuard()`，集成组在 `toastMsg` 入口处加一行守卫调用；`immersion.js` 提供 `immFlushToastBuffer()`，在弹窗关闭回调里调。**不得改 toast 文案与 feed 渲染逻辑本身。**
- 递事弹窗本身是模态层：打开时遮罩盖住地图与工作台，禁止穿透点击；关闭前不接受新的递事弹窗（新事项只入队）。手机横屏端同款呈现（横屏 844×390 下弹窗居中、最大宽 560px、可滚动）。

### 1.3 弹窗通用形态（所有 12 项共用一套壳）

- 左侧：发言人头像（`portraitImg(speaker, 64)`）+ 姓名 + 岗位 + 来处（如「行无疆·广州 1 店」「财务管理中心」）；右侧：标题一行、正文 2–4 句游戏世界里的话、关键数字行（金额/天数/单号，用等宽数字）；底部：选项按钮（2–3 个，主选项鎏金，次选项描边）+「稍后再说」（可稍后的事项才有）。
- 选项按钮必须带后果提示小字（如「将扣 ¥20,000」「口碑可能再掉一些」），不许出现「点了像没点」的假按钮；每个选项点下后先执行真实后果、再给一句回音（发言人一句话 + feed 一行），最后关弹窗弹下一件。
- 语音语气：按 `life.js` `_empTone(e)` 的四档性格（外向/尽责/宜人/稳健）选句式模板，不新造性格系统；台词模板集中放 `immersion.js` 顶部 `IMM_LINES`，便于界面组校对文案红线。

## 2. 老板声望与头衔（#7，先定，因为它是各条的共用显示）

- 展示：顶栏常驻三段——「董事长 · 声望 N · 〈媒体评价一句〉」。声望值与评价句只读派生，不另存（除 `immersion.prestige` 缓存当日值供晨报/周例会引用；缓存每日日界重算）。
- 声望公式（新数值，推荐值）：`声望 = clamp(round(0.35 × 品牌口碑 + 0.30 × 估值档 + 0.20 × 门店档 + 0.15 × 现金健康档), 0, 100)`。
  - 品牌口碑：`GAME.state.customers` 四客层加权口碑 `custWeightedRep` 均值（0–100 分口径，取 8 家详细店均值；无数据时取 60）。
  - 估值档：`valLatestSummary()` 的 `midC` 换算——< ¥5,000 万 → 30；¥5,000 万–2 亿 → 55；¥2–10 亿 → 75；> ¥10 亿 → 90；无报告 → 40（不自造估值，只分档）。
  - 门店档：`GAME.sel.storeCount()`——< 20 家 → 30；20–69 → 55；70–149 → 75；≥150 → 90。
  - 现金健康档：`GAME.sel.cash()` 对比下月刚性支出（发薪 `SIM.calcPayrollSummary().totalCost` + 经营贷日息 ×30）：现金 < 1 个月刚性支出 → 20；1–3 个月 → 60；> 3 个月 → 90。
- 头衔档（只显示，不改任何权限）：声望 < 40「新锐掌舵人」；40–59「稳健经营者」；60–79「城中名号」；80–89「餐饮大亨」；≥90「传奇董事长」。头衔只出现在顶栏与晨报称呼里，不进审批链、不改权限。
- 媒体评价一句（按声望档 + 最近 7 天最大事件轮换，模板在 `IMM_LINES`）：例如 60–79 档「本地餐饮头条：行无疆稳扎稳打，广州同行都在看它下一步」；口碑 < 45 时优先显示差评向评价「食客议论：最近几家店的出品不太稳」；刚开新店 7 天内优先「新店开业，街坊排队尝鲜」。评价句是展示文案，不产生数值影响。
- 数据落点：读 `GAME.sel.storeCount/cash`、`custWeightedRep`、`valLatestSummary()`、`SIM.calcPayrollSummary()`；写 `GAME.state.immersion.prestige={value, title, pressLine, day}`（日界重算）；声望变化本身不直接改口碑/客流——影响只通过各条玩家选项的真实后果发生（声望是结果，不是杠杆）。
- 量级：小。验收：顶栏三段常驻；声望随估值报告/口碑/门店数/现金档变化而变；无报告不崩（显示「暂无估值报告」）；文案无架构术语。

---

## 3. 逐项设计

### #1 秘书晨报（小）

- 触发：每天第一次打开游戏（读档后 `SIM.day` 与 `immersion.lastMorningDay` 不同）**或**日界跨天（`SIM._onDayBoundary` 之后）。只弹一次/天；若开局时队列已有更高优先级事项，晨报排队、当天仍弹（不因排队而丢）。玩家点「稍后再说」后当天不再弹（记 `lastMorningDay=当天`，避免骚扰）。
- 展示：发言人林静姝（董事会秘书，pid 1，`portraitImg(1, 64)`）。标题「早安，董事长」。正文五行（全部是读数，不新算）：
  1. 昨日营收：`SIM.lastSettle`（`rev`、`profit`、最佳门店 `topStore`、亏损门店数 `warnCount`）；无结算数据时写「昨日还没有结算数字」。
  2. 今日最急 3 件事：取自队列当前最高优先级的 3 件未处理事项标题（危机/欠薪/异常优先）；不足 3 件时补「今日暂无急事」。
  3. 天气与竞品：`SIM.weatherFactor(day)` 映射「晴/多云/有雨/大雨」+ `rivalActiveActions()` 当日对手动作一句（如「粤陈记在珠江新城的新店还在筹备」）；无动作写「对手今天没新动作」。
  4. 待审批几件：`GAME.sel.pendingApprCount()` + 其中金额最大的一件标题与金额。
  5. 现金够不够：`GAME.sel.cash()` 对比本月剩余刚性支出（发薪 `SIM.calcPayrollSummary().totalCost` 未发部分 + 经营贷日息 `GAME.sel.op385DailyInterest()×剩余天数`），结论只分三档：「够用到月底」「勉强够用，要留神」「不够，先想办法」。
- 玩家选项：「知道了」（关闭，记 `lastMorningDay`）／「去处理最急的一件」（关闭晨报，直接弹队首事项）／每行数字可点进详情（营收→财务总表、审批→审批中心、竞品→竞争页；跳转只打开现有页面，不新做页面）。
- 真实后果：晨报本身不扣钱、不改数值（它是汇报，不是动作）；「去处理」只是出队顺序控制。**禁止把晨报做成只改文案的假动作集合**——晨报里的每一件急事都必须对应队列里真实存在的事项，点进去能真处理。
- 数据落点：读 `SIM.lastSettle`、`GAME.sel.pendingApprCount/cash/op385DailyInterest`、`SIM.weatherFactor`、`rivalActiveActions()`、`SIM.calcPayrollSummary()`、`GAME.state.immersion.queue`；写 `immersion.lastMorningDay`。
- 量级：小。验收：每天首次打开必弹一次；五行数字与游戏内实际数字一致（抽查营收、待审批数、现金三项）；排队时不丢；点进详情能到达现有页面。

### #2 员工主动请示弹窗（中）

- 触发：由现有模拟事件触发，不新造事件源。五类触发源（任一满足即入队，`sourceKey` 去重）：
  1. 差评发酵：`custDayTick` 内投诉升级（`CUST_ESCALATE_VAL` 触发、`complaints` 中同一门店 3 日内未处理投诉 ≥3 条）→ 请示人：该店店长（pid 204–211 按店取）。
  2. 离职风险：`computeIntent(e) ≥ 75` 的员工出现（`lifeDayTick` 扫描到）→ 请示人：HR 总监林小梅（pid 111）。
  3. 供应商断供：库存共享池任一食材 `row[3] < 2`（`GAME.sel.lowStock()` 非空）且该食材当日无在途采购单 → 请示人：采购经理贾春梅/蒋娜（pid 53/54）。
  4. 现金告急：`GAME.sel.cash()` < 下 7 天刚性支出（发薪分摊 + 经营贷日息 ×7 + 待执行审批金额合计）→ 请示人：财务总监郑会计（pid 98）。
  5. 预算超 90%：任一部门预算执行率 ≥90%（`SIM.deptTick` 的 `_finRule` 同口径）→ 请示人：该部门总监（按 `DEPTS` 取 `lead` 姓名 → `portraitPid`）。
- 展示：请示人头像 + 一句话（模板示例，`IMM_LINES.ask`）：差评发酵——「董事长，广州 1 店这道菜这两天差评压不住了，食客都在说等太久，要不要先把它下架冷静几天？」；离职风险——「林静姝手下有个骨干最近心思不在活上了，我怕她真走，您看要不要我先去谈一次？」；断供——「白云肉联那批肉明早到不了，后厨周五的菜单要缺一道主菜，是换备选还是先限量？」；现金告急——「账上现金只够撑一周，下周发薪和几笔待付款撞在一起，您看先缓哪一笔？」；预算超 90%——「运营中心这个月预算已经用了九成，剩下半个月的巡店和培训，您看是追加还是先收一收？」
- 玩家选项（每类 2 个主选项 + 稍后；每个选项必须走现有函数）：
  - 差评发酵：①「先下架这道菜」→ 调现有门店下架接口（菜品域在售菜单摘牌；若该店无下架入口则改为 `custAddImpulse(storeId, null, null, null, 'priceDown')` 的反向口径——**不许只写文案**，落点以集成时菜品域实际入口为准，见 §7 拍板点 2）+ `feed` 回音；②「先不管，盯着」→ 不做动作，但该投诉 2 天后若仍未处理，按 `custDayTick` 正常升级（`badReview` 冲击照常落账）。
  - 离职风险：①「你先去谈，留人要紧」→ 该员工 `satisfaction +6`、`stress -5`（`life.js` 同口径的加减幅：培训完成 +3 满意度为参照，谈心取 +6）、`memAdd(e, '老板安排 HR 谈心', '关怀')`，7 天内 `computeIntent` 重算后若仍 ≥75 再入队一次（只再入队一次）；②「先放一放」→ 不做动作，员工按 `lifeAttrition` 正常流程走（≥75 仍可能离职）。
  - 断供：①「换备选供应商，先保住菜单」→ 走现有采购单创建（备选供应商下单，金额按现有采购价口径；无备选时该选项置灰并注明原因）；②「先限量供应」→ 该店当日 `trafficFactor` 口径不变，但 `feed` 记一笔、该店 `health -1`（与飞行检查 -2 同量级的一半，取 -1）。
  - 现金告急：①「去谈一笔经营贷」→ 跳转银行贷款页（不直接放款；放款仍走 `borrowOp385`，3.85%）；②「先缓一缓待付款」→ 打开待执行审批清单，玩家自选缓付（缓付 = 不执行，`execAppr` 不调用，单子留在「已批准·待执行」）。
  - 预算超 90%：①「追加 10% 预算」→ 走现有预算调整审批（`newAppr` 建一笔预算调整单，金额 = 该部门月预算 ×10%，进审批链，不直接改数）；②「先收一收」→ 该部门 `deptTick` 下一周期内不再新发采购/培训申请（`immersion.budgetHold={deptId, untilDay}`，`deptTick` 守卫读它——见 §6 落点表）。
- 数据落点：读 `GAME.sel.lowStock/pendingApprCount/cash`、`computeIntent`、`custState().complaints`、`SIM.deptTick` 预算口径；写 `GAME.state.employees.list` 目标员工字段（`satisfaction/stress/memory`）、门店 `health`、采购单、`newAppr` 单据、`immersion.budgetHold`、`EVLOG`。
- 量级：中。验收：五类触发各实测一次（用种子/快进构造）；每个选项点下后对应数值真实变化（查 `satisfaction`、库存单、审批单、现金）；「先不管」2 天后升级照常发生。

### #3 审批签字仪式（小）

- 触发：每次批准/驳回时，替代审批卡片内的小按钮（`renderAppr` 的 `data-ok/data-no/data-rt` 按钮改为打开签字仪式弹窗；卡片列表本身不动）。
- 展示：文件递到面前——申请人头像（`portraitImg(applicant, 48)`，申请人无头像时用姓氏首字圆牌）、单号 `a.no`、类型、金额（等宽数字）、审批链（`a.levels` 逐级：角色 + 姓名 + 状态 ✓/▶/○ + 已签意见）、当前审批人（玩家代签的这一级高亮）。背景为深蓝文件卡 + 鎏金边（与顶栏配色一致）。
- 玩家选项：「签名批准」（落款「董事长」+ 日期 + 盖章动效：金印由小放大落下 300ms，随后单子飞进「已办」堆动效 400ms）／「驳回」（必须写一句话理由，输入框为空时按钮置灰并提示「驳回要写一句话理由」，与现有 `renderAppr` 校验一致）／「退回修改」（理由同样必填）／「先不签」（关闭，单子留在待审批）。
- 真实后果：与现有完全一致，不新造语义——批准调 `apprAct(id, 'approve', opinion)`（多级链流转下一级；全部通过后 `status='已批准'`，预算占用保留，**批准 ≠ 付款**）；驳回调 `apprAct(id, 'reject', opinion)`（`releaseBudget` 释放预算占用）；退回调 `apprAct(id, 'return', opinion)`（预算占用保留，见 `appr.js` 现状）。盖章与飞入动效是纯表现层，不产生数值。
- 数据落点：读 `APPR`（经 `GAME.state.approvals.list`）、`a.levels`、`a.amount`；写：只走 `apprAct`，仪式层不直接改 `APPR`。
- 量级：小。验收：批/驳/退回三路与旧按钮结果完全一致（预算占用、状态、feed 各抽查一单）；驳回空理由签不上；多级单逐级流转时链上状态正确；动效不阻塞操作（可跳过动效直接进下一单）。

### #4 进店视察（大；本稿按推荐值定为**轻版先上线**）

- 决定（已按任务授权定案，不再请示）：**先做轻版（量级中），重版（推门进店全景）留 v1.7。**理由：轻版复用现有单店详情页，不新增场景；重版需新做进店场景与后厨状态模拟，超出 v1.6 容量。
- 触发（轻版）：玩家主动点地图上任一家店的图钉 → 单店详情顶部新增「店长汇报」区（不改地图图钉点击本身）；或店长邀约：门店 `health` 单日跌 ≥5 分、或该店当日差评 ≥2 条时，店长发一条入队请示「老板，您要不要来店里看一眼？」→ 点「去店里看看」打开同一详情页。
- 展示（轻版，详情顶部三行）：① 店长一句话汇报（模板按 `health`/营收/差评三取一，例如「今天午市翻台不错，就是后厨两个人请假，出餐慢了些」）；② 今日三数：今日客流（`SIM.today.orders` 按店拆分；无拆分时用 `settleDay` 昨日客流 + 今日截至当前 `flowState`）、后厨状态（出餐平均分钟 `CUST` 的 `_custCookAvgMin` 同口径：<16 分钟「顺畅」/16–25「偏慢」/ >25「告急」）、健康分 `s.health`；③ 三个拍板按钮（见下）。
- 玩家选项（三个拍板按钮，每个必有真实后果）：
  1. 「表扬店长」→ 店长 `satisfaction +5`、`mood +5`，`memAdd(店长, '老板来店里表扬了大家', '表扬')`；该店 `health +1`（上限 100）；`feed` 一行。冷却：同一店 7 天内只能表扬一次（`immersion.praiseLog`）。
  2. 「训话」→ 店长 `satisfaction -4`、`stress +6`；该店当周 `deptTick` 诊断派单优先级提高（`immersion.scoldLog` 记店 + 7 天，`_opsRule` 读它——见 §6）；`health` 不变（训话不直接加健康分，避免数值白送）。连续训话同一店 3 次/月，店长 `computeIntent` 可能过 75 线并触发 #2 离职风险请示（联动是真实的，不是文案）。
  3. 「下令整改」→ 走现有整改任务：`SIM.data.addTask({name:'进店视察整改：'+店名, dept:'质量安全中心', owner:'孙丽', due:SIM.day+3, pr:0})`（与 `SIM.handlers.inspection` 同口径）；该店 `health -1` 当日（整改期阵痛，取飞行检查 -2 的一半）；整改任务完成后（`pr=100`）`health +3`（完成结算由现有任务完成逻辑触发，`immersion.js` 只记 `rectifyLog` 供任务完成时查）。
- 数据落点：读 `GAME.sel.storeById`、`SIM.today/flowState`、`_custCookAvgMin`、`s.health/mgr`；写店长员工字段、门店 `health`、`SIM.data.addTask`、`immersion.praiseLog/scoldLog/rectifyLog`、`EVLOG`。
- 量级：轻版中。验收：8 家详细店逐店点开均有汇报区；三按钮各点一次数值真实变化；表扬冷却生效；整改任务 3 天后完成结算 `health +3`；重版不做（v1.7 候选，见 §8）。

### #5 对手出招新闻推送（小）

- 触发：竞争系统事件发生时入队（不新造对手行为）。触发源 = `rivals.js` 既有动作：`rivalOpenStore`（新开店）、`rivalStartPromo`（降价/促销）、二期挖角 `rivalPoachStart`（一期恒空，**不触发**，不写假挖角）、爆款模仿（菜品域 `custNoteNewDish` 后对手跟进事件；若菜品域无此事件，本触发源留空、不编造）。
- 展示：「本地餐饮头条」卡片 + 品牌总监孙悦（pid 78）一句话简报。示例：开店——「粤陈记杀入珠江新城，离我们广州 1 店不到一公里」；降价——「味先生全场八五折，午市已经开始排队了」；模仿爆款——「老广记上了跟我们招牌菜很像的新菜，定价还低两块」。
- 玩家选项（2 个；价格战类用实测公式，见下）：
  - 开店/模仿：「去看看怎么应对」（跳转竞争页，玩家在现有竞争页操作）／「先不管」（不做动作；对手压力系数 `rivalPressureFactor` 按现有日 tick 自然结算）。
  - 降价/促销（三选一，**只在降价类推送上出现**，复用实测公式）：①「跟降一档」→ `rivalSetPriceFactor(store, 当前价 ×0.95)`，该店客流系数回到 0.96（`RIVAL_PROMO_CAP`），同时该店毛利按现有 `settleDay` 口径自然下降（降价本身不另补系数）；②「不跟降，做促销」→ 按 `RIVAL_PROMO_BURN_MIN/MAX` 烧钱 ¥3,000–6,000/日、7–14 天（取中值 ¥4,500/日 × 10 天 = ¥45,000，分日扣，每日 `GAME.mut.money.spend`，现金不足当日停促并 feed 提示），客流系数同样回到 0.96；③「不理会」→ 客流系数 0.88（`RIVAL_PROMO_BASE`）按现有结算自然生效，不额外扣钱。
  - 数字锚：应对后损失约为不应对的三分之一（审计实测结论）；计入贴身开店距离压力（1km 档 0.88）时为 0.46——推送文案里不写公式，只写「跟降能稳住大半客流，但毛利会薄一些」这类游戏世界里的话。
- 数据落点：读 `rivalActiveActions()`、`rivalPressureFactor(store, day)`、`GAME.state.rivals.log`；写 `rivalSetPriceFactor`、促销烧钱（`GAME.mut.money.spend`，`immersion.promoBurn={storeId, untilDay, perDay}` 记账）、`EVLOG`。
- 量级：小。验收：开店/降价各实测一次；跟降后系数 0.96、不理会 0.88（查 `rivalPressureFactor`）；促销 10 天分日扣款、现金不足停促；挖角不弹假推送。

### #6 危机总监急报（中）

- 触发：危机苗头出现（`crisisRaiseOmen`）或成案（`crisisOpenCase`）时入队；舆情预警（差评发酵升级）时若 `crisisState().omens` 有同店苗头则合并为一报（不双弹）。发言人按危机类型取总监：食安/卫生 → 品控总监周敏（pid 140）；劳资 → HR 总监林小梅（pid 111）；投诉发酵/舆情 → 客服总监何晓彤（pid 172）；其余 → 品牌总监孙悦（pid 78）。
- 展示：对话式弹出——出了什么事（`c.sub || c.kind` + 门店 + 已影响的客层一句）、还剩几天（`deadlineDay - SIM.day`，苗头 5 天 / L2 2 天 / L3 1 天）、要花多少钱（按所选应对现算，见下）。倒计时每天日界重算，过期按 `crisisDayTick` 自然升级（升 2/3 级、口碑冲击 `crisisApplyImpulse` 落账）。
- 玩家选项（3 个，**全部直接调 `crisisAct`，不另写处置逻辑**；选项按危机等级从 `CRISIS_ACTIONS` 取，示例为 2 级投诉发酵）：
  1. 「先赔付安抚，再发声明」→ `crisisAct(id,'compensate')`（¥1,000/人，最多 5 人）+ `crisisAct(id,'statement')`（¥0）；合计质量 +60（30+30），满足 L2 质量线 30 与组合要求（`crisisComboMet`：赔付 + 声明/核查），大概率压回 1 级观察。
  2. 「只发声明，先看看」→ `crisisAct(id,'statement')`（¥0，质量 +30）；质量线过但组合不过（缺赔付），不压回，继续倒计时——玩家会看到「还差赔付」。
  3. 「先内部查清楚」→ `crisisAct(id,'investigation')`（¥2 万，质量 +30）或 `crisisAct(id,'verify')`（¥0，质量 +15）；查清楚本身不压回，需后续再选赔付/声明（弹窗关闭后危机仍在队列/危机页，玩家可再处置；`immersion.js` 在 `doneLog` 记「已查，未结」）。
  - 现金不足：任一选项扣款失败（`crisisAct` 返回 `{ok:false, reason:'现金不足'}`）时按钮置灰并注明「现金不够，先想办法」，不记假账。
- 数据落点：读 `crisisState().active/omens`、`deadlineDay`、`CRISIS_ACTIONS`；写：只走 `crisisAct`（内部 `GAME.mut.money.spend` + `quality/heat` + `crisisTryResolve`）；`EVLOG` 由 `crisisLog` 与队列共记。
- 量级：中。验收：苗头/成案各实测一次；三选项分别结算（质量分、组合、压回/不压回与 `crisisComboMet/crisisQualityMet` 一致）；倒计时与 `deadlineDay` 一致；过期自然升级。

### #7 老板声望与头衔（小）

- 见 §2（共用显示，先定）。本条验收并入 §2。

### #8 员工主动找老板（中）

- 触发：员工状态变化时（日界 `lifeDayTick` 扫描后，`immersion.js` 读扫描结果入队；不改 `life.js` 扫描逻辑）。三类，每人每 30 天最多找一次（`immersion.talkLog`）：
  1. 离职风险求谈：`computeIntent(e) ≥ 70`（比 `lifeAttrition` 的 75 线早 5 分，给玩家留人窗口）→ 员工本人当面一句（`_empChatReply(e)` 同口径台词）。
  2. 优秀员工邀功：`perf` 连续两日全公司第一（`SIM.lastSettle` 无此口径，取 `EMP` 按 `perf` 排序第一且 `perf ≥ 85`，连续 2 天由 `immersion.topPerfLog` 自记）→ 员工本人一句。
  3. 老员工求调岗：司龄 `yrs ≥ 5` 且 `satisfaction < 55` → 员工本人一句（调岗意愿）。
- 展示：员工本人头像（`portraitImg(e, 64)`，EMP.id 即 pid）+ 当面一句话 + 两个回应选项。示例：求谈——「董事长，我最近一直在想，是不是该换个地方看看了。」；邀功——「这个月我带的组业绩全公司第一，您看能不能给我个说法？」；调岗——「干了五年了，我想换个岗位试试，一直待在一个地方有点熬不动了。」
- 玩家选项与真实后果（每类 2 个）：
  - 求谈：①「留下来，我给你加薪」→ 该员工 `salary` 按现有薪档上浮一档（取 `DEPT_POS` 该岗位薪档上限 ×1.1 封顶，取整到百；加薪立即进 `SIM.calcPayrollSummary` 下月口径，不补发历史），`satisfaction +10`、`stress -8`，`memAdd(e,'老板亲自谈心并加薪留人','关怀')`；②「好聚好散」→ 不挽留，员工按 `lifeAttrition` 正常流程走（不立即开除；`intent` 不变，仍可能离职，离职后按现有交接流程）。
  - 邀功：①「发一笔奖金」→ 奖金 ¥2,000（推荐值：取月薪约 1/5 的量级；走 `GAME.mut.money.spend`，现金不足置灰），员工 `satisfaction +8`、`mood +6`，`memAdd(e,'老板当面发奖金','表扬')`；②「口头表扬」→ 免费，`satisfaction +3`、`mood +4`；两次口头表扬无奖金后，第三次邀功时该员工 `satisfaction -5`（画饼的代价，`immersion.praiseOnlyLog` 计数）。
  - 调岗：①「同意，换个岗位」→ 走现有调岗（`talent.js` 调岗函数；目标岗位按现有随机/部门内空缺口径，不新做自选目的地——调岗目的地自选是表①候选，不在本轮）；②「先缓一缓」→ 不做动作，`satisfaction -3`，30 天后可再来一次。
  - **不回应**：事项在队列里放满 3 天未处理 = 拒绝回应：求谈类 `satisfaction -5`、邀功类 `satisfaction -3`、调岗类 `satisfaction -3`（`immersion.js` 日界结算过期时执行，记 `doneLog: expired`）。
- 数据落点：读 `EMP`（`perf/satisfaction/stress/yrs/salary`）、`computeIntent`、`_empChatReply`；写目标员工字段、奖金 `GAME.mut.money.spend`、调岗走现有调岗函数、`immersion.talkLog/topPerfLog/praiseOnlyLog`、`EVLOG`。
- 量级：中。验收：三类各实测一次；加薪进下月发薪口径；奖金真扣钱；不回应 3 天后满意度真实下降；30 天冷却生效。

### #9 配送异常「人」递到面前（中）

- 触发：异常单产生时（`_delivAnomaly` 记 `order.anomaly` 后，`immersion.js` 订阅 `GAME.on('delivery')` 或日 tick 扫描 `delivState().orders` 中 `anomaly && !anomaly.immNotified` 的单）。只推三类：骑手迟到（`rider_late`）、出餐延迟（`cook_delay`）、超时（`timeout`）；其余异常（取消/地址有误/损坏/拒收/丢失）已有 `_delivAnomaly` 自动处置（改派/退款），不再重复推，只进 feed。
- 展示：调度主管杨阳（pid 191）带头像来报：「老板，D134 这单骑手到店迟到了，顾客已经等了 25 分钟，餐还在路上。」附单号、门店、已等分钟、订单金额。
- 玩家选项（3 个，当场选）：
  1. 「改派另一位骑手」→ `delivReassignOrder(id)`（现有改派：旧骑手减负、新骑手重算路程；无空闲骑手时返回 `null`，按钮置灰并注明「现在没有空闲骑手」）。
  2. 「先补偿顾客 ¥10 券」→ `order.cost.compensation += 10`（与 `_delivAnomaly` 超时赔付同口径 ¥10），签收时从现金扣（现有 `delivSignOrder` 结算口径）；同时 `custAddImpulse(storeId, null, null, null, 'delivBad')` 的反向——**不**：补偿不直接加口碑，只记 `anomaly.handled='已补偿顾客 ¥10'`，口碑影响仍走 `custDayTick` 的配送扫描（`_custScanDelivery`）自然结算，避免双算。
  3. 「先晾着，等等看」→ 不做动作；异常单按 `_delivAnomaly` 已有后果自然发展（超时再升级、差评按 `custDayTick` 落账）。
  - 组合限制：一单只能选一次（选后 `anomaly.immNotified=true`，不再重复入队）；改派与补偿可先后做，但第二次需玩家去配送中心手动操作，不再二次弹窗。
- 数据落点：读 `delivState().orders/riders`、`order.anomaly/etaMin/cost`；写：只走 `delivReassignOrder` / 改 `order.cost.compensation` 与 `anomaly.handled`；`EVLOG`。
- 量级：中。验收：迟到/出餐延迟/超时三类各实测一次；改派后骑手确实换人；补偿 ¥10 进签收结算；晾着后差评照常落账；一单只推一次。

### #10 供应商亲自来谈价（中）

- 触发：价格指数大幅波动 / 主力准时率掉阈值时。现有系统**没有供应商价格指数模块**（库存是总部共享池，`GAME.state.inventory.items`，无供应商注册表；`kitchen.js` 的 `suppliers` 字段为空预留），因此本条触发源与价格表由 `immersion.js` 自建（见下），不伪装成现有模块有：
  - 触发源 A（价格波动）：`immersion.supplierIndex`（见数据落点）任一品类指数单日波动 ≥8% 或 7 日累计 ≥15%（指数每日日界按确定性随机游走，见下）。
  - 触发源 B（准时率）：主力供应商准时率 < 85%（准时率同样由 `immersion.js` 自记：每次到货事件 `SIM.handlers.delivery` 触发时记一笔准时/迟到；种子值 92%，每月初重置）。
  - 触发后供应商找上门：发言人为该品类主力供应商（显示名取审计原文「白云肉联」等；供应商名只作显示，不进员工花名册、无头像——用首字圆牌 + 「供应商」标识，**不许盗用员工头像冒充供应商**）。
- 展示：「白云肉联的李老板亲自来了」+ 一句话还价（涨价时：「最近肉价涨得厉害，这批货我得提 5%，不然真供不起了」；准时率掉时玩家占优：「上个月有两批货迟到了，您看这价能不能再让一让？」）。
- 玩家选项（3 个，谈成谈崩都有人味、有数值）：
  1. 「接受新价」→ 该品类 `supplierIndex` 按对方报价锁定 30 天（`immersion.priceLock={cat, idx, untilDay}`）；采购单价按锁定指数结算（见落点）。
  2. 「再压 3%」→ 成功率 60%（确定性随机：`(day*7+catHash)%10 < 6`）：成功则指数 -3% 锁定 30 天；失败则对方拂袖而去，该品类 7 天内无谈价入口、且断供概率上升（`immersion.supplierStrain={cat, untilDay}`，期间 `lowStock` 触发阈值从 `<2` 收紧为 `<3`，即更容易触发 #2 断供请示）。
  3. 「走人，换备选」→ 该品类切换备选供应商（`immersion.supplierAlt`），指数 +2%（备选贵一点）但准时率重置为 95%，30 天内不再谈价。
- 数据落点：**新表**（`immersion.js` 自有，不改库存模块）：`GAME.state.immersion.supplier={index:{肉类:100,...}, lock:{}, strain:{}, onTime:{}, alt:{}}`；指数游走：每日 `index += round((rng(day,cat)-0.5)*4)`， clamp 85–115；采购单价落点：集成时在采购单创建处（现有 PO 生成）读 `immPriceFor(cat)` 乘以基准价——**拼接点待集成组确认**（见 §7 拍板点 1）。谈价本身不直接扣钱；价格只通过后续采购单结算进成本。
- 量级：中。验收：波动 ≥8% 当日入队；三选项各实测一次（压价成功/失败各一次，用种子构造）；锁定 30 天内采购单价确实按锁定指数走；失败后 7 天无谈价入口且断供请示更敏感。

### #11 顾客投诉信（小）

- 触发：差评产生时（`custAddComplaint` 新投诉入队扫描；尤其重大客诉：1 星差评、或出餐 ≥25 分钟导致的差评——审计实测因果链：出餐 25 分钟 → 差评 → 健康 72→70 → 复购 25.78%→24.58%）。普通差评（2 星）只进投诉列表不弹信；重大客诉才弹信（每店每天最多 1 封，避免刷屏）。
- 展示：信件样式（非对话）：「老板亲启」+ 写清哪家店、等了多久（`_custCookAvgMin` 或订单等餐分钟）、想要什么（按 `kind` 取模板：出餐慢→「想要一个说法和一张券」；卫生→「想要退款和整改」；态度→「想要一句道歉」）。发言人：客服专员宋洋/黄慧敏（pid 185/186，代递信件，头像为递信人，信末署名顾客匿名「一位等了 25 分钟的客人」）。
- 玩家选项（3 个）：
  1. 「致歉补券 ¥20」→ `custHandleComplaint(id, 'coupon', 20)`（默认 ¥20，可在信里改 ¥15/¥20/¥30 三档；内部 `GAME.mut.money.spend` + `replied` 行回补进 `pending`）。
  2. 「退款」→ 退该单金额（`order.amount` 或客单价 ¥33，取订单实额；无订单引用时退 ¥33）：`GAME.mut.money.spend(退款额, '客诉退款')` + `custHandleComplaint(id, 'reply')`（标记已处理，回复行不回补——退款本身已是补偿，不双算）+ `custAddImpulse(storeId, seg, ...)` **不另调**（避免与 `replied` 行叠加）。
  3. 「先晾着」→ 不做动作；投诉按 `custDayTick` 正常升级（3 日未处理 `badReview` 冲击落账，`CUST_ESCALATE_VAL`）。
- 数据落点：读 `custState().complaints`（`id/storeId/seg/kind/day`）、`_custCookAvgMin`；写：只走 `custHandleComplaint` / `GAME.mut.money.spend`；`EVLOG`。
- 量级：小。验收：重大客诉弹信、普通差评不弹；三选项各实测一次（补券 ¥20 真扣钱且 `replied` 回补进 `pending`；退款退实额；晾着 3 天后升级冲击落账）；每店每天最多 1 封。

### #12 执行付款仪式（小）

- 触发：审批通过后（`status='已批准'` 且 `execDone=false` 的单子进入待执行清单）。财务总监郑会计（pid 98）拿着单子来请款：「老板，这笔 ¥10,000 可以付了」（金额取 `a.amount` 实额）。触发方式二选一（推荐值：**攒单制**，见下）：① 单笔到账即入队（单子少时）；② 每天 17:00 汇总一次（待执行 ≥1 笔时郑会计一次拿来，清单内逐笔点「付款」）。**本稿定②攒单制**：避免每批一单就弹一次打断玩家；单笔紧急（金额 ≥ ¥50,000）仍即时入队。
- 展示：请款单列表（每笔：单号、标题、金额、审批链已过几关、执行说明 `a.execLabel`）；每笔一个「付款」按钮 + 底部「全部付款」。
- 玩家选项：「付款」（逐笔）／「全部付款」／「先不付」（关闭，单子留在待执行清单，可稍后从财务页待执行清单再付）。
- 真实后果：只走 `execAppr(id)`（现有执行：`money` 类扣现金、改 `status='已付款'`、`execDone=true`，其余类型走各自执行分支；现金不足时 `execAppr` 不扣款、单子不动——**不许仪式层先扣款再调 `execAppr` 造成双扣**）。「全部付款」逐笔调 `execAppr`，中途现金不足即停，停下处注明「现金不够，剩下的先留着」。
- 数据落点：读 `GAME.state.approvals.list`（`status='已批准'`）、`GAME.sel.cash()`；写：只走 `execAppr`；`EVLOG`。
- 量级：小。验收：批完的单子 17:00 汇总请款；逐笔付款扣款与 `execAppr` 一致；现金不足停在当笔、不双扣；¥50,000 以上大单即时请款。

### #13 发薪日仪式（小）

- 触发：每月 1 日（`(day % 30) === 1`，与 `SIM._onDayBoundary` 发薪日同一口径）。**关键改动（流程级，不改发薪函数）**：日界自动发薪改为「先出单据、等人签字」——`SIM.disbursePayroll()` 仍在日界被调，但本轮新增守卫：若 `immersion.payrollCeremony` 开启（v1.6 默认开），日界只生成单据（`status='待发'`，不扣款），随后财务总监郑会计（pid 98）带单据入队请玩家签字；玩家签字后才调 `disbursePayroll()` 完成扣款。守卫实现见 §6（`sim.js` `_onDayBoundary` 发薪分支加一行 `immersion` 守卫调用；`disbursePayroll` 本身不改，同月去重仍以它为准）。
- 展示：一页发薪单：「本月发薪 ¥X 万 · 人均 ¥X · 五险一金 ¥X」（读 `SIM.calcPayrollSummary()`：`count/gross/netPay/corpExtra/totalCost`；门店工资另列 `SIM.payroll.storeAccruedC` 合计；创始人月薪 ¥6 万另行注明「创始人月薪另走资本账户」，不混入本单）。附现金够不够（`GAME.sel.cash()` vs `totalCostC`）。
- 玩家选项（3 个）：
  1. 「签字确认，发放」→ 调 `SIM.disbursePayroll()`（同一单据、同一函数；成功后 `SIM.say` 现有播报照常，员工存款按 `life.js` 月循环记一次，不双算）。
  2. 「现金不够，先发一半」→ **不做**（发薪不拆半：拆半会打穿 `disbursePayroll` 的同月去重与欠薪单口径）。现金不够时该选项置灰，文案写「现金不够发全月，先去筹钱」（引导玩家去贷款/缓付，见 #2 现金告急）。
  3. 「先不发」→ 单据留在 `status='待发'`，当天 17:00 再提醒一次；次日仍未发，按 `disbursePayroll` 现有欠薪逻辑生成欠薪记录（`ARR-<ym>`）+ `fin.payroll.arrears` 事件 + 员工 `satisfaction` 按 `life.js` 现有欠薪口径自然下降（仪式层不另扣满意度）。
- 数据落点：读 `SIM.calcPayrollSummary()`、`SIM.payroll.slips/storeAccruedC`、`GAME.sel.cash()`；写：只走 `SIM.disbursePayroll()`；`immersion.payrollCeremony=true`（默认开，可在设置页关，关了恢复旧流程日界自动扣款）。
- 量级：小。验收：每月 1 日先出单据、签字后才扣款；签字前现金不动；现金不足置灰且不拆半；次日未发欠薪单与现有口径一致；关闭仪式恢复旧流程。

### #14 对手与媒体来信（中）

- 触发：对手动作（`rivalOpenStore/rivalStartPromo`，与 #5 同源但**不同形态**：#5 是快讯推送，#14 是正式来信，二者去重——同一对手动作 7 天内只以一种形态出现，优先 #5 快讯，#14 只在玩家 3 天内未处理 #5 时升级为来信）或媒体约采访（口碑波动触发：品牌加权口碑 7 日内波动 ≥8 分，或新店开业 7 天内，媒体发来采访邀约）。
- 展示：信件样式。来信人：对手品牌负责人（显示名，如「粤陈记」，无头像——用品牌色圆牌 + 品牌名，**不许盗用员工头像**）或媒体记者（显示名「本地餐饮头条记者」，同样无头像圆牌）。信文示例：对手——「听说你们广州 1 店最近生意不错，我们在珠江新城的新店下个月开业，到时候见。」；媒体——「想约您聊聊行无疆这半年的打法，读者很关心你们怎么看待现在的竞争。」
- 玩家选项与真实后果（每类 2 个）：
  - 对手来信：①「回信，约个饭」→ `custAddImpulse` **不调**（回信不是口碑动作）；改为：对手关系值 `immersion.rivalRapport[brandId] +10`（新字段，0–100），下次该品牌促销概率 `RIVAL_PROMO_CHANCE` 在 `rivalDayTick` 读它时 ×0.8（缓和，见 §6 守卫）；`feed` 一行。②「不回」→ 无事发生；对手按现有 `rivalDayTick` 自然行动。
  - 媒体采访：①「接受采访」→ 品牌口碑：`custAddImpulse` 全店 `kind='replied'` 行的一半量（推荐值：取 `CUST_IMPACT.replied` 各客层值 ×0.5，`lagDays` 按 `CUST_SEG_LAG`）+ 声望 `immersion.prestige` 下次日界重算时自然上升；**不影响股价**（公司未上市，`capital.js` 无自家股价；「影响股价」是审计原文的说法，本稿按现实口径纠正为只影响口碑与声望，见 §7 拍板点 3）。②「拒绝采访」→ 口碑无变化；`immersion.pressDeclined++`，连续拒绝 3 次后 30 天内不再来约（`immersion.pressCooldownUntil`）。
- 数据落点：读 `GAME.state.rivals.log`、`custBrandRep`、口碑 7 日波动（`immersion.repHistory` 自记，每日一笔）；写 `immersion.rivalRapport/pressDeclined/pressCooldownUntil`、`custAddImpulse`（仅采访接受）、`EVLOG`。
- 量级：中。验收：对手动作 7 天内快讯与来信不双弹；接受采访口碑回补量 = `replied` 行一半；拒绝 3 次后 30 天不再来约；无股价变动（查 `capital.js` 无自家股价写入）。

### #15 周例会（大）

- 触发：每周固定时间——每周一 9:00（`SIM.weekdayOf(day)===1` 且 `min===540` 时入队；若玩家当时不在线，读档后补弹当周例会一次）。有重大事项（进行中危机 ≥1 件、或现金告急、或新店开业 7 天内）时加开一次（周四 9:00，同口径）。
- 展示：会议桌形态（非单人弹窗）：顶部「周例会 · 第 N 周」+ 议程（按优先级取 3–5 项：危机/发薪/对手/预算/人事各取队首一件）；各总监轮流一句话汇报（带头像，按 `DEPTS` 取总监：运营王建国 pid 8、供应链赵天宇 pid 51、品牌孙悦 pid 78、财务郑会计 pid 98、人力林小梅 pid 111、拓展刘志强 pid 129、品控周敏 pid 140、配送周建军 pid 189；只取与议程有关的 3–5 人，不凑 13 人）。每人汇报后玩家可点「追问」（展开该事项详情行，不新开弹窗）或「拍板」（直接执行该事项的默认选项，见下）。
- 玩家选项（每议程 1 个拍板 + 会末 2 个）：
  - 议程拍板：每项议程的拍板 = 该事项在队列里的主选项（危机→#6 选项 1、预算→#2 追加/收一收、对手→#5 跟降/不管），**不另写新后果**，执行后该事项从队列移除、进 `doneLog`。
  - 「打断追问」：只展开详情（读数），不产生数值、不消耗议程；每人最多追问一次（防无限展开）。
  - 会末：「散会，纪要进任务督办」→ 生成纪要：每项议程的拍板结果写成一条 `SIM.data.addTask({name:'周例会纪要：'+议程标题, dept:责任部门, owner:汇报总监, due:SIM.day+3, pr:0})`，并写 `GAME.state.cross.meet` 一条会议记录（`XMEET` 现有结构：`{st:'已召开', ...}`，字段按 `cross.js` 会议记录口径）；「今天先散会，纪要不记」→ 不生成任务、不记会议（玩家主动放弃督办）。
- 数据落点：读 `GAME.state.immersion.queue`（议程来源）、`DEPTS` 总监名单、`GAME.state.cross.meet`；写 `SIM.data.addTask`（纪要任务）、`XMEET` 会议记录、`EVLOG`、`immersion.meetingLog`（周次、上次例会日）。
- 量级：大。验收：每周一 9:00 准时开；议程 3–5 项均来自真实队列事项；拍板结果与单事项处理结果一致；纪要任务 3 天后可查；加开条件（危机/现金告急/开业）各实测一次；不在线时读档补弹一次且只补一次。

---

## 4. 数值总表（新数值一览，全部为推荐值）

| 数值 | 推荐值 | 出处/依据 |
|---|---|---|
| 晨报「最急 3 件」 | 取队列最高优先级 3 件 | 复用队列 |
| 表扬冷却 | 同店 7 天 1 次；`health +1`、`satisfaction/mood +5` | 轻版新值（飞行检查 -2 的一半量级反向） |
| 训话 | `satisfaction -4`、`stress +6`；月训 3 次可能触发 #2 | 新值（培训 +3 满意度的反向量级） |
| 整改 | 当日 `health -1`，任务完成后 `+3` | 飞行检查 -2 的一半 / 巡店回访改善量级 |
| 留人谈心 | `satisfaction +6`、`stress -5` | 培训 +3 的两倍（老板亲自谈心更重） |
| 加薪留人 | 薪档上限 ×1.1 封顶，取整到百；进下月发薪口径 | `DEPT_POS` 薪档口径 |
| 邀功奖金 | ¥2,000；口头表扬 `+3`；两次口头后第三次 `-5` | 新值（月薪约 1/5） |
| 供应商压价 | 成功率 60%，成功 -3% 锁 30 天；失败 7 天无谈价 + 断供阈值收紧 | 新值 |
| 供应商指数游走 | 每日 ±2%，clamp 85–115；波动 ≥8%/日或 ≥15%/7日触发 | 新值 |
| 促销烧钱 | ¥4,500/日 ×10 天（取中值） | `RIVAL_PROMO_BURN` 中值 |
| 媒体采访回补 | `CUST_IMPACT.replied` 各客层 ×0.5 | 复用口碑行 |
| 对手缓和 | 回信后该品牌促销概率 ×0.8 | 新值（`RIVAL_PROMO_CHANCE=0.25` 的缓和） |
| 声望权重 | 口碑 35% / 估值档 30% / 门店档 20% / 现金档 15% | 新值（§2） |
| 队列保留 | 无 `dueDay` 事项保留 7 天；`doneLog` 上限 100 条 | 新值 |
| 晨报 | 每天 1 次；稍后后当天不再弹 | 新值 |
| 投诉信 | 重大客诉才弹；每店每天最多 1 封 | 新值（因果链：出餐 25 分钟 → 差评） |
| 付款汇总 | 每日 17:00；≥¥50,000 即时请款 | 新值 |

## 5. 验收标准（分项验收 + 整轮验收）

- 分项：每条「验收」小节逐项实测（Playwright + Vitest，按 `sandbox/TESTING.md` 流程；测试只测 `immersion.js` 与守卫，不改现有模块测试）。
- 整轮：① 连续快进 30 天（发薪日 ×1、周例会 ×4、晨报 ×30），队列无丢失、无重复弹同一事项、无 `pageerror`；② 危机全流程（苗头→成案→处置→压回/升级）走通一次，口碑冲击只经 `addImpulse`；③ 现金不足全路径（发薪/补券/危机/促销）均置灰或走欠薪，不出现负现金、不双扣；④ toast 缓冲：弹窗期间 toast 不盖弹窗，关闭后按序吐出；⑤ 文案巡检：按 `game_ui_copy_audit` 逐条看副标题/面包屑/空态，无架构术语、无功能清单。
- 回归红线：15 项全部只读/只调现有函数；`twin.html` 不手拼（走 `scripts/build-twin.mjs`）；`format` 仍为 1；旧档读入不丢队列、不丢声望缓存。

## 6. 模块—文件落点表

### 6.1 新模块 `sandbox/immersion.js`（全部新逻辑只放这里）

| 函数 / 常量 | 职责 |
|---|---|
| `IMMERSION_READY`（就绪旗） | 守卫：函数声明提升、var 初始化不提升，仿 `DELIV_READY` / `RIVALS_READY` 教训 |
| `IMM_LINES`（台词模板表） | 15 项全部台词模板（晨报五行、请示五类、危机、投诉信、来信等），按发言人性格取句式；界面组校对文案红线的唯一位置 |
| `IMM_PRIORITY`（优先级表） | §1.1 优先级顺序 |
| `IMM_PRESTIGE_WEIGHTS` / `immPrestige()` | §2 声望公式与头衔档、媒体评价句 |
| `immState()` / `immEnsure()` | 懒种子 `GAME.state.immersion`（`queue/current/doneLog/prestige/supplier/talkLog/...`），旧档补齐 |
| `immEnqueue(item)` | 唯一入队入口：去重、校验源对象、写 `EVLOG` |
| `immDequeue()` / `immShowNext()` / `immCloseCurrent(result)` | 出队、弹下一件、关闭结算（执行选项后果 → `doneLog` → 下一件） |
| `immSnooze(id)` / `immExpireSweep(day)` | 稍后（队尾 + 4 小时）、过期结算（按各条过期后果） |
| `immToastGuard()` / `immFlushToastBuffer()` | 弹窗期间 toast 缓冲与关闭后吐出（§1.2） |
| `immMorningBrief()` | #1 晨报：五行读数组装、`lastMorningDay` |
| `immAskScan(day)` | #2 请示扫描：五类触发源日界扫描（差评/离职/断供/现金/预算） |
| `immSignAppr(id)` | #3 签字仪式壳：渲染文件卡、盖章动效、调 `apprAct` |
| `immStoreVisit(storeId)` | #4 轻版：详情顶部汇报区 + 三拍板按钮 |
| `immRivalFlash(rivalEvent)` | #5 对手快讯：三选项（跟降/促销/不管） |
| `immCrisisAlert(caseId\|omenId)` | #6 危机急报：三选项直调 `crisisAct` |
| `immTalkScan(day)` | #8 员工找老板扫描（三类）+ 不回应 3 天结算 |
| `immDeliveryAlert(orderId)` | #9 配送异常：改派/补偿/晾着 |
| `immSupplierScan(day)` / `immPriceFor(cat)` / `immSupplierTalk(cat)` | #10 供应商指数游走、准时率自记、谈价三选项 |
| `immComplaintLetter(complaintId)` | #11 投诉信：三档补券/退款/晾着 |
| `immPayRequest()` | #12 请款汇总（17:00 攒单 + ¥5 万即时） |
| `immPayrollCeremony()` | #13 发薪仪式：单据页、签字、守卫开关 |
| `immLetter(kind, refId)` | #14 对手与媒体来信 |
| `immWeeklyMeeting()` | #15 周例会：议程组装、追问/拍板、纪要进 `addTask` + `XMEET` |
| `immRestore()` | 读档恢复：`showing→queued`、过期结算一次 |
| `IMM_SUPPLIER_SEED` / `immSupplierIndex` | #10 供应商指数与准时率自记表 |
| `immRepHistory`（口碑 7 日波动自记） | #14 媒体触发源 |

### 6.2 要改的现有文件与函数（只列，不改；改动均由集成组按拼接流程做）

| 文件 | 函数 / 位置 | 改动内容（只加守卫调用或入口，不改原逻辑） |
|---|---|---|
| `sandbox/sim.js` | `SIM._onDayBoundary` | 日界后调 `immMorningBrief` 入队判断、`immAskScan`、`immTalkScan`、`immSupplierScan`、`immExpireSweep`；发薪分支（`(day % 30)===1`）加 `immersion.payrollCeremony` 守卫（开则只生成单据不扣款，见 #13） |
| `sandbox/sim.js` | `SIM.handlers.payday` | 9:00 发薪事件：仪式开启时不直接 `disbursePayroll`，改为入队请款（与日界守卫同一口径，二者去重） |
| `sandbox/sim.js` | `SIM.dispatch` / `SIM.schedule` | 周一 9:00 周例会事件调度（`kind:'immersion-meeting'`，`SIM.handlers` 加一分支只做入队） |
| `sandbox/sim.js` | `SIM._onDayBoundary`（发薪后） | 每日 17:00 请款汇总调度（`kind:'immersion-pay'`，只做入队） |
| `sandbox/appr.js` | `renderAppr` | 卡片内 `data-ok/data-no/data-rt` 按钮改为打开 `immSignAppr(id)`（列表与 `apprAct` 不动） |
| `sandbox/crisis/crisis.js` | `crisisRaiseOmen` / `crisisOpenCase` | 成功后调 `immEnqueue`（#6 入队；函数本身不改） |
| `sandbox/competition/rivals.js` | `rivalOpenStore` / `rivalStartPromo` | 成功后调 `immEnqueue`（#5 入队；`rivalDayTick` 读 `immersion.rivalRapport` 做促销概率 ×0.8 缓和，见 #14） |
| `sandbox/customer/customers.js` | `custAddComplaint` / `custDayTick`（投诉升级处） | 新重大投诉调 `immEnqueue`（#11）；升级处调 `immAskScan` 的差评发酵分支（#2） |
| `sandbox/delivery.js` | `_delivAnomaly` | 记异常后调 `immEnqueue`（#9；三类才推，见 #9） |
| `sandbox/life.js` | `lifeDayTick` / `lifeAttrition` | 日界扫描后调 `immTalkScan`（#8）；`computeIntent ≥75` 处调 `immAskScan` 的离职分支（#2） |
| `sandbox/store.js` | `GAME.state` | 加 `immersion: null` 域声明（注释写明懒种子、随整体克隆进档） |
| `sandbox/ledger.js` | `EVLOG.record` | 不改；`immersion.js` 调现成接口记 Tier A |
| `sandbox/cross.js` | 会议记录渲染（`crossMeet`） | 不改逻辑；#15 纪要写入的 `XMEET` 记录按现有字段口径写 |
| `ui-framework/prototype/scripts/build-twin.mjs` | 拼接清单 | 加 `sandbox/immersion.js`（放在 `portraits.js` 之后、`twin.html` 拼接末段之前；顶部常量随文件一起拼，见 `game-dev/AGENTS.md` 拼接教训） |
| `twin.html`（经 build-twin 生成，不手改） | 顶栏 | 加声望三段（§2）与铃铛/待办入口（队列清单）；`toastMsg` 入口加 `immToastGuard()` 一行守卫（实现见 §1.2；`hq.js`/`wb.js` 内的 `toastMsg` 定义处二选一，以实际定义处为准） |
| `twin.html`（经 build-twin 生成，不手改） | 地图图钉 / 单店详情 | 图钉点击进单店详情不变；详情顶部加 #4 轻版汇报区 |
| `sandbox/save.js` | 存档恢复（`②` 各分支） | 加 `immersion` 域恢复分支：缺失补懒种子、读档调 `immRestore()`（`format` 仍为 1） |
| `sandbox/tests/`（新增） | `immersion.test.js`（Vitest + fast-check） | 队列去重/优先级/过期、声望公式、五类请示触发、三选项结算；Playwright 冒烟：晨报/签字/发薪/周例会各一次 |

## 7. 需要组长拍板的口径（3 项）

1. **供应商价格落点**：现有系统没有供应商价格指数模块，`immersion.js` 自建指数表。采购单价落点需集成组确认——在现有采购单创建处读 `immPriceFor(cat)` 乘基准价，还是只把指数当展示、不进采购结算（后者会让 #10 谈价变成假动作，本稿不推荐）。请组长定拼接点。
2. **#2 差评发酵「先下架这道菜」的落点**：菜品域在售菜单摘牌入口待核实（B 组实测菜品面板 0 按钮，14 个动词入口未找到）。若摘牌入口确实不存在，本稿备选为调 `custAddImpulse` 反向口径 + `feed` 回音，但这弱于「下架」的承诺。请组长定：是补一个摘牌入口，还是接受备选口径。
3. **#14「影响股价」的纠正**：审计原文写「回应/不回应影响口碑与股价」，但公司未上市，`capital.js` 无自家股价。本稿定为只影响口碑与声望，不影响股价。请组长确认此纠正（若用户坚持要股价影响，需另立「媒体影响估值预期」口径，不在本轮）。

## 8. 不在本轮（已排除，勿顺手做）

- 6 个死按钮（财务总表 5 个范围按钮、工作台「提交审批」）与资本买入断链（银证转账）：不在 v1.6，另立项。
- 进店视察重版（推门进店全景 + 后厨状态模拟）：留 v1.7。
- 挖角（`rivalPoachStart` 二期恒空）、抢铺位（`rivalWatchSite/rivalTakeSite/rivalLockSite` 三期）：不编假事件。
- 调岗目的地自选、营销 A/B 结算、会员运营台等表①事项：不在 v1.6。
- 发薪拆半、供应商头像盗用员工头像、晨报编造数字：本稿已明文禁止。

---
*设计：系统组 · 2026-12-05 · 只写设计稿，未改任何游戏代码，未碰 twin.html。*
