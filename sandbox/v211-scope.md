# twin v2.11 实施规格 · 对手挖角 / 抢点 / 融资 / 新品动作补齐

> 状态：规格（侦察员出品，2026-12-11）。开发组按此规格写代码，不许自由发挥。
> 范围只动 `sandbox/competition/rivals.js`、`sandbox/capital/capital.js`、`sandbox/dish/dishes.js`（一处桥接调用）、
> `sandbox/hq.js`（选址评估行）、`sandbox/talent.js`（挖角标记显示）。不写代码、不碰 `twin.html`、不改任何源码以外的文件。
> 依据：`COMPETITION-DESIGN.md`（下称「竞争稿」）、`CAPITAL-DESIGN.md`（下称「资本稿」）、
> `DISH-DESIGN.md`（下称「菜品稿」）、`CUSTOMER-DESIGN.md`（下称「口碑稿」）、
> 现行源码 `competition/rivals.js`、`capital/capital.js`、`dish/dishes.js`、`hq.js`、`talent.js`、`life.js`、`expand.js`、`store.js`。
> 文中「稿未给数，v2.11 规格定值」表示设计稿没有给数值、由本规格定死初值，日后只改参数区。

## 0. 现状核实（开发前已确认的事实，规格建立在其上）

### 0.1 `st.log` 真实结构

- `GAME.state.rivals.log` 为数组，条目 `{day, brandId, kind, text}`，上限 `RIVAL_LOG_CAP = 120`，超了裁最旧
  （`rivalLog(st, brandId, kind, text, day)`，`rivals.js:251`）。
- 现有 `kind` 值（全部已在用）：`open-announce`（公示，含「花了 ¥X」后缀）、`open`（开业）、
  `promo-start`、`promo-end`、`stance`（转守势/恢复进攻）、`backlash`（抹黑被揭穿）、
  `spend` / `debit`（`rivalExternalSpend` / `rivalExternalDebit` 的外部支出/扣款 kind）。
  `settleLog` 是另一条数组（对手日结审计，`{day, brandId, kind, amount, text}`，上限 400），不进大事记、不进资本市场。
- `st.poach`（数组）、`st.siteWatch`（对象）已在 `rivalState()` 种子与老档补齐里占位，但恒空；
  `GAME.mut.rivals.poachStart / poachResolve / watchSite / takeSite / lockSite` 现为守卫恒返回 `null / false`
  （`rivals.js` 末段）。v2.11 把这五个守卫换成真实现，不得另起新入口名。
- `st.seq` 为动作序号（开店/促销已用 `st.seq++` 生成 id 与随机盐）；新动作沿用同一 `seq`，不得另起计数器。

### 0.2 现有对手动作（v2.10 为止）

| 动作 | 触发口径 | 冷却/上限 |
|---|---|---|
| 贴身开店 `rivalOpenStore` | 目标店广州、营收前列或健康 ≥85、1.5 km 内无该品牌店；`RIVAL_OPEN_CHANCE 0.10`/日 | 单品牌同时筹备 ≤1；全场每 25 天最多新开 1 家（`lastOpenDay`）；开店费 ¥40–80 万 |
| 促销 `rivalStartPromo` | 味先生主力 `RIVAL_PROMO_CHANCE 0.25`/日；其余品牌仅新店开业首周跟一次 | 单品牌同时 ≤1 场；两场间隔 ≥10 天；烧钱 ¥3,000–6,000/日，钱烧完提前结束 |
| 守势 | `brand.cash < RIVAL_DEFENSIVE_CASH 350,000` 自动转守势，只维持不进攻 | 回血自动恢复；`stance` 写 log |
| 观察期/梯次开放 | `rivalUnlockFor(seedDay)`：新档 `{promo: 244, open: 251, site: 251, poach: 258}`；老档种子日起 7 天宽限后梯次（`+7 / +14 / +21`） | 见 §7.3：v2.11 新增 `finance / dish` 两档 |

### 0.3 资本事件口 `capEventDaily` 第④段（v2.10 定案，v2.11 沿用不动框架）

- 只读已持久化进存档的 `rivals.log` 条目；每轮只消费 `day ∈ (st._evtRivalDay, 当日)`，即**滞后一日**；
  消费后水位 `st._evtRivalDay` 前移（随 capital 域存档走），不重不漏。
- 冲击只写该品牌自己的对手股（`CAP_POOL p.rival === brandId`），写**次一交易日**，
  经 `_capAddShock` 累加（同标的同日多源取和），再受涨跌停钳制。
- 冷却：按**品牌 + kind**，`CAP_PARAMS.event.rivalCooldownDays = 5` 个交易日，只拦冲击不拦新闻；
  新闻直接转发 `log.text` 原文并传对手股代码。
- 现有映射：`open-announce → rivalOpen [0.02, 0.05]`、`open → rivalOpenDone [0.01, 0.03]`、
  `promo-start → rivalPromo [-0.06, -0.03]`、`stance`（text 含「手头紧」才算）`→ rivalStance [-0.05, -0.02]`、
  `promo-end` 只发新闻不给冲击；`backlash` 等其余 kind 不消费。
- 推论：v2.11 新 `kind` 若不写进 §④ 的 if 链，资本市场默认不消费；本规格 §3 逐个定死每个新 kind 的去向。

### 0.4 现有玩家应对框架（新应对一律接在这里，不新增孤立面板）

| 入口 | 位置 | 现行口径 |
|---|---|---|
| 营销活动 | 营销页「进行中活动」/ 运营中心 A/B 实验推广 | 花预算 → `SIM._mktBoostUntil = max(…, gDay + 14)`，全场客流 +8%（`sim.js:357`，`hq.js:1022` 同款 14 天） |
| 调价 `priceFactor` | 单店详情，四档 0.85 / 0.9 / 1.0 / 1.1 | `rivalSetPriceFactor`；客流弹性 `RIVAL_PRICE_TRAFFIC`（0.85→1.09、0.9→1.06、1.1→0.95）；促销吸走系数按价差回升（不跟降 0.88 → 跟降 0.96） |
| 诊断派单 | 运营中心「门店经营诊断系统」`mod.sp === 'diag'`（`hq.js:1003`） | 派单进 `XTASK` 督办，48h 内复查；健康回升 → `trafficFactor` 健康项回升 |
| 挽留加薪 | 人才总览离职风险卡 `data-raise` / 员工档案 `data-ea="raise"`（`talent.js`） | `newAppr('薪资调整', …, amt×12, …)`，`ap.empId / ap.raiseAmt`；执行钩子 `appr.js:103`：`salary += raiseAmt; risk = '低'` |
| 面谈挽留 | 人才总览 `data-risk`（`talent.js`） | `risk = '低'; workload = max(80, workload − 25)` |
| 晋升挽留 | 人才页「管理层与继任」任免（`talent.js:232`） | 现行任免效果；继任 `succession(d)` |
| 抢先立项 | 总部管理 → 拓展建设中心 → 选址评估与工程督办（`hq.js:940`，`mod.sp === 'expops'`），行按钮 `data-exp-site` | 点击即 `newAppr('门店选址', '拓展建设中心', '刘志强', 116000, '选址立项：' + s[0], …)`，行内显示「已报批」 |
| 扩张管线 | `expand.js createPlan(city, count)`，单店投资 `PER_STORE = 116,000` | 八站流程，耗时 = 基础天数 ×（100/部门效率）×（1+缺编率×1.5）；第 4 站现金不足阻塞 |
| 跟学对手菜 | 菜品研发页「对手爆款」列表（`dish/dish-ui.js:197`，`dishes.js:698` 跟学已落地） | 菜品稿 §6：预算 70%、周期 60%、品质上限 −8、无新品期（上架即「稳定」） |
| 买对手股票对冲 | 资本市场中心个股页（`capPlaceOrder`，资本稿 §9.2 明许） | 现行 A 股规则（T+1、涨跌停、费用分项）；无新 UI |

---

## 1. 挖角（poach）

### 1.1 状态形状

`st.poach` 数组，条目（进行中与历史同表，历史不删除）：

```js
{id:'poach' + seq, brandId, empId, empName, storeId,  // 店长时为其门店 id（按店名在 stores.list 里找），总部骨干时为 null
 offerPct, offerMonthly, salaryAtStart,
 state:'进行中' | '已挖走' | '未挖动' | '已放弃',
 startDay, deadlineDay, tries:1}
```

- 品牌新增字段：`brand.lastPoachDay`（初值 `seedDay - 999`，种子与老档补齐时补）。
- 员工标记：被接触的员工对象上写 `emp.poachMark = {brandId, brandName, deadlineDay}`，结算时删除（成功挖走的员工随 `empLeave` 移出 `EMP`，标记随之消失）。
- `rivalActiveActions()` 增加 poach 条目：`{kind:'poach', brandId, brandName, empId, empName, daysLeft, text}`；
  `rivalSuggestions()` 增加 poach 建议（见 §5.1）。

### 1.2 触发条件（五道门全满足才发起；判定用 `rivalRand(day, brandId, 'poach')`）

1. `day >= st.unlock.poach`（新档 258，老档种子日 +21）。
2. 品牌 `stance === '进攻'`，且 `day >= brand.nextActDay`。
3. 全场进行中挖角 `< 2`（`RIVAL_POACH_MAX_ACTIVE = 2`），且 `_rivalActiveCount(st) < RIVAL_MAX_ACTIVE`（3，见 §5.3）。
4. 该品牌 `day - brand.lastPoachDay >= 30`（`RIVAL_POACH_BRAND_COOLDOWN = 30`）。
5. `rivalRand(day, brandId, 'poach') < RIVAL_POACH_CHANCE`（初值 `0.12`）。
6. 目标池非空（见 §1.3）；另资金闸门：品牌 `cash >= RIVAL_POACH_CONTACT_COST + 猎头成本预估`
   （猎头成本预估 = `round(offerMonthly × 12 × 0.15)`，`offerMonthly` 按候选人现薪算；不够则不发起）。

### 1.3 目标池与挑选（竞争稿 §3.3 定死）

- 候选人（满足全部）：`EMP` 成员；在职；`computeIntent(e) >= 45`（`RIVAL_POACH_INTENT_MIN = 45`，现行公式 `life.js:150` 原样调用）；
  且满足以下任一：
  - (a) 总部骨干：`ability >= 78`（`RIVAL_POACH_ABILITY_MIN`）或 `perf >= 88`（`RIVAL_POACH_PERF_MIN`，竞争稿「perf 前列」定死为 88）；
  - (b) 门店店长：`slot === '店长'` 且其门店 `health >= 80`（`RIVAL_POACH_MGR_HEALTH_MIN`）。
- 排除：已有进行中挖角的员工；`st.poach` 历史里同一人 `day - startDay < 60`（`RIVAL_POACH_EMP_COOLDOWN = 60`，竞争稿 §3.3「同一人 60 天内不再挖」）。
- 挑选：候选人按 `computeIntent` 降序、再按 `ability` 降序取第一名；品牌偏好：
  `yuechen / laoguang` 优先店长（店长排前面再按上款排序），`weixiansheng / diandou` 优先总部骨干。
- 店长门店定位：按 `emp.dept`（店名字符串，如「行无疆·广州1店」）在 `GAME.state.stores.list` 里按 `name` 找；找不到则 `storeId = null`，仍可挖（只不产生门店健康影响，见 §1.5）。
- 口径注记：店长的 `emp.dept` 是店名不是部门 id，`computeIntent` 内查 `DEPT_POS[e.dept]` 落空时走现行回退带宽 `'¥7–9k'`；
  本规格不另造店长意愿公式，就用 `computeIntent` 原样（裁决见 §8 C4）。

### 1.4 流程与数值

- 出价：`offerPct = round((1.2 + rivalRand(day, brandId, 'poach-offer' + st.seq) × 0.2) × 100) / 100`（1.20–1.40）；
  `offerMonthly = round(salaryAtStart × offerPct)`（元/月）。
- 发起日：`st.seq++`；`brand.lastPoachDay = day`；`brand.nextActDay = day + 30`；
  `deadlineDay = startDay + 3`（`RIVAL_POACH_DECISION_DAYS = 3`，竞争稿 §3.3）。
  写 `poach-start` log（见 §1.6），发 `EVENTS 🆚`（`rivalEvent`），并 `feedAdd('人力资源中心', empName, text, '人事')`。
- 决策期内：玩家应对见 §5.1；除应对外无任何中间结算；`deadlineDay` 当天日推进（`_rivalDayTickOne` 新增步骤 1.5，见 §7.4）结算，先算放弃、再算去留。

### 1.5 结算（`deadlineDay` 当天，按顺序只走一条）

1. **放弃**（`poach-giveup`）：`requiredMonthly = ceil(现月薪 × 1.2)`，`annualRequired = requiredMonthly × 12`；
   若 `annualRequired > brand.cash × 0.08`（`RIVAL_POACH_BUDGET_PCT = 0.08`，竞争稿 §3.3「单次挖角预算 = cash 的 8%」），
   对手放弃。结算：`state = '已放弃'`；品牌付接触成本 `¥5,000`（`RIVAL_POACH_CONTACT_COST`，`cash -= 5000`，
   `settleLog` 记 `{kind:'poach-contact', amount:-5000}`）；删 `emp.poachMark`；写 log（§1.6）。
   （现月薪含玩家决策期内已执行的加薪——这就是挽留加薪生效的口径。）
2. **挖走**（`poach-done`）：不满足放弃，且 `offerMonthly > 现月薪 × 1.15`（`RIVAL_POACH_LEAVE_OFFER_MIN = 1.15`）
   且 `computeIntent(emp) >= 50`（`RIVAL_POACH_LEAVE_INTENT_MIN = 50`，结算日重算）。
   结算：`state = '已挖走'`；品牌付猎头成本 `round(offerMonthly × 12 × 0.15)`（`RIVAL_POACH_HEADHUNT_PCT = 0.15`，
   `cash` 扣减，`settleLog` 记 `{kind:'poach-headhunt', amount:-X}`；若扣后 `cash < 0` 则按 `max(0, cash)` 实扣并记实扣额——
   发起时资金闸门已保证够付，此为兜底）；`empLeave(emp, '被' + brandName + '挖走')`（走现行离职通道）；
   若为店长且 `storeId` 找到：`GAME.mut.stores.setHealth(storeId, health - 3)`（`RIVAL_POACH_MGR_STORE_HEALTH_HIT = 3`，竞争稿 §3.3），
   并往 `XTASK` 队首加 `{name:'补招' + emp.pos + '（' + emp.name + '离职空缺）', dept:'hr', owner:'招聘经理', due: day + 7, pr:0}`
   （`typeof XTASK` 守卫，无 `XTASK` 时只 `logFlow`，不另造招聘入口）；写 log，发 `EVENTS 🆚`。
3. **未挖动**（`poach-fail`）：其余情形。结算：`state = '未挖动'`；品牌付接触成本 `¥5,000`（同上）；
   删 `emp.poachMark`；写 log（不发 `EVENTS`，只 `feedAdd` 人事动态一条）。

### 1.6 `st.log` kind 与 text 句式（游戏世界内表述，禁止架构词）

| kind | 写入时点 | text 句式（`{}` 为填入值） |
|---|---|---|
| `poach-start` | 发起日 | `{brand}找上了{dept名}·{pos}{name}，开出比现在高{pct}% 的薪水，{name}还在考虑，3 天内要答复`（`pct = round((offerPct − 1) × 100)`；店长时 `{dept名}` 为店名） |
| `poach-done` | 结算日（挖走） | `{name}被{brand}挖走了，去那边做{pos}，月薪涨到 ¥{offerMonthly}` |
| `poach-fail` | 结算日（未挖动） | `{name}没走，留了下来，{brand}这次没挖动` |
| `poach-giveup` | 结算日（放弃） | `{brand}放弃挖{name}了：这边加薪留人后，对方开不出更高的价` |

- `rivalEvent`（`EVENTS 🆚` + 竞品情报 feed）只发 `poach-start` 与 `poach-done`；`poach-fail / poach-giveup` 只写 log + 人事动态 feed。

---

## 2. 抢点位（site）

### 2.1 状态形状与舞台（先核实再定死）

- 舞台是 `BIZ.sites`（`suite.js:40` 的 5 行数组，字段 `[店名, 商圈, 面积, 月租字符串, 客流, 竞品数, 评分, 回本]`）；
  现行活页面的渲染在 `hq.js:940`（`expops` 模块），`suite.js` 本身是归档文件不拼入 twin（竞争稿 §12），
  **抢点只接 `hq.js expops` 的表，不碰 `suite.js`**。
- 5 行现值：科学城·万达广场店 91 分、番禺·大学城北亭店 86 分、白云·嘉禾望岗店 84 分、
  海珠·客村丽影店 79 分、荔湾·上下九步行街店 72 分。评分 ≥85 的只有前两行。
- `st.siteWatch` 对象，键 = `BIZ.sites` 下标（数组无 id，下标即键；点位被拿下补新行后下标重排，见 §2.4）：
  ```js
  st.siteWatch = { [index]: {brandId, sinceDay, deadlineDay, state:'盯梢中' | '已拿下' | '已保住', lockedUntil: 0} }
  ```
- 新增 `st.siteSeen = {}`（下标 → 首次见到日；`rivalState()` 种子与老档补齐时，全部现有点位记 `siteSeen[i] = seedDay`），
  以及品牌字段 `brand.lastSiteDay`（初值 `seedDay - 999`）。
- `rivalActiveActions()` 增加 site 条目：`{kind:'site', brandId, brandName, siteIndex, siteName, daysLeft, text}`；
  `rivalSuggestions()` 增加 site 建议（见 §5.2）。

### 2.2 触发条件（竞争稿 §3.4 定死）

1. `day >= st.unlock.site`（新档 251，老档种子日 +14）。
2. 品牌 `stance === '进攻'`，且 `day >= brand.nextActDay`；品牌顺序老广记优先、粤陈记次之（`RIVAL_SITE_BRAND_ORDER = ['laoguang', 'yuechen']`）。
3. 目标点位：`score >= 85`（`RIVAL_SITE_SCORE_MIN = 85`）；`day - siteSeen[index] >= 15`（`RIVAL_SITE_IDLE_DAYS = 15`，竞争稿 §3.4「静置超过 15 天」）；
   该下标无进行中盯梢；全场同时被盯点位 `<= 1`（`RIVAL_SITE_MAX_ACTIVE = 1`）；且 `_rivalActiveCount(st) < 3`。
4. 该品牌 `day - brand.lastSiteDay >= 20`（`RIVAL_SITE_BRAND_COOLDOWN = 20`，竞争稿 §3.4「拿点后 20 天内不再盯下一个」）。
5. `rivalRand(day, brandId, 'site') < RIVAL_SITE_CHANCE`（初值 `0.15`）。
6. 资金闸门：品牌 `cash >= RIVAL_OPEN_COST_MIN`（¥400,000，拿下后要立刻开店，见 §2.4）；
   且该品牌当前无筹备中门店（拿下后立刻开店须有筹备位；若有筹备中则本次不盯）。

### 2.3 流程

- 发起日：`deadlineDay = startDay + 10`（`RIVAL_SITE_DEADLINE_DAYS = 10`，竞争稿 §3.4）；
  写 `site-watch` log（§2.5），发 `EVENTS 🆚`；选址评估行出现「`{brand}`已在接触」标记 + 倒计时（`hq.js expops` 渲染，见 §5.2）。
- 倒计时内玩家应对见 §5.2；到期日日推进（步骤 1.5）结算。

### 2.4 结算与补点

- **玩家立项保住**：倒计时内玩家点「立项签约」（见 §5.2 R1）→ 当场 `state = '已保住'`，写 `site-lost` log，
  对手退出；`siteSeen[index] = day`（闲置时钟重启，该点 15 天内不再被盯）；该品牌 `nextActDay` 不变。
- **到期被拿下**（`site-taken`）：倒计时内无立项、无有效锁点 → 到期日：
  1. `BIZ.sites.splice(index, 1)` 移除该行（`BIZ.sites` 不进存档，读档后由种子重建——老档行为不变；本规格不改存档）；
  2. 末尾补一个新候选点位（确定性生成，见下）；
  3. `brand.lastSiteDay = day`；`state = '已拿下'`；写 `site-taken` log，发 `EVENTS 🆚`；
  4. 对手在该点位立刻开店：调 `rivalOpenStore(brandId, {siteZone: 原点位商圈, siteName: 原点位店名})`，
     **绕过全场 25 天开店间隔**（`lastOpenDay` 闸门，竞争稿 §3.4「这是它最快的开店路径」），
     但仍受单品牌同时筹备 ≤1 与资金闸门约束（发起时已保证两者，本步正常成功；若返回 null，仍记 `site-taken`，
     并在同一条 log 末尾加一句「新店还在筹钱，晚几天动工」——不得静默吞掉失败）。
  5. 其余 `siteWatch` 条目下标随 `splice` 重排：结算后按新 `BIZ.sites` 重建键（仅「已拿下/已保住」的历史条目保留原下标文本，不再参与判定；进行中条目只有 1 个，不存在重排歧义）。
- **补点生成**（竞争稿「候选库生成规则沿用现有 sites 的字段口径」，但现行代码无生成器，本规格定死公式）：
  从 `expand.js PLAN_CITIES['广州']` 顺序取第一个商圈名，其名不作为子串出现在现行 `BIZ.sites` 任一店名/商圈中；
  新行 `[商圈名 + '店', 商圈名 + '商圈', 面积, 月租, 客流, 竞品数, 评分, 回本]`，其中
  面积 = `(150 + floor(rand × 110)) + ' ㎡'`；月租 = `'¥' + (42000 + floor(rand × 44) × 1000).toLocaleString()`；
  客流 = `(3.1 + rand × 3.0).toFixed(1) + ' 万'`；竞品数 = `28 + floor(rand × 61)`；
  评分 = `72 + floor(rand × 13)`（72–84，恒 `< 85`，不立刻再被盯）；回本 = `(11 + floor(rand × 11)) + ' 个月'`。
  `rand` 取 `rivalRand(day, brandId, 'site-new' + st.seq)`（同一行内多次调用须用不同盐后缀，依次取流）。
  若广州 12 个商圈已全部用完（理论上限），则复用最后一个商圈名加「二店」后缀。

### 2.5 `st.log` kind 与 text 句式

| kind | 写入时点 | text 句式 |
|---|---|---|
| `site-watch` | 发起日 | `{brand}已经在跟{siteName}的房东谈，10 天内可能签下来` |
| `site-taken` | 到期日 | `{siteName}被{brand}拿下了，正在那边筹备开店`（开店失败时末尾加「新店还在筹钱，晚几天动工」） |
| `site-lost` | 玩家立项日 | `{siteName}我们先立了项，{brand}那边退了` |
| `site-locked` | 玩家锁点日（玩家动作，见 §5.2 R2） | `我们给{siteName}付了定金，{brand}那边先等一等，30 天内不会签给别人` |

---

## 3. 融资（finance）

> 竞争稿 §3 只列了开店/促销/挖角/抢点四种行为，融资无设计稿触发口径；
> 本节触发、金额、效果均为 v2.11 规格定值（标「稿未给数」），唯一稿依据是资本稿 §9.2
> （四对手为同名上市公司、财报读 rivals 域）与 §10.5（并购咬合：对手 cash 枯竭时可谈收购其门店资产——融资是反向动作）。

### 3.1 状态

- 不新增 rivals 域数组。品牌字段新增 `brand.lastFinanceDay`（初值 `seedDay - 999`）；
  全场字段 `st.lastFinanceDay`（初值 `seedDay - 999`，种子与老档补齐时补）。
- 融资是**当日完成**的瞬时事件，不进 `rivalActiveActions()`，不占 `RIVAL_MAX_ACTIVE` 名额。

### 3.2 触发条件

1. `day >= st.unlock.finance`（新档 251，老档种子日 +14，与开店/抢点同档）。
2. 品牌 `stance === '进攻'`；`day - brand.lastFinanceDay >= 60`（`RIVAL_FIN_BRAND_COOLDOWN = 60`）；
   全场 `day - st.lastFinanceDay >= 30`（`RIVAL_FIN_GLOBAL_COOLDOWN = 30`）。
3. 品牌 `cash < 2,000,000`（`RIVAL_FIN_CASH_MAX`，稿未给数：手头宽裕的品牌不融资）。
4. `rivalRand(day, brandId, 'fin') < RIVAL_FIN_CHANCE`（初值 `0.08`）。

### 3.3 数值与真实影响

- 金额：`amount = 800000 + floor(rivalRand(day, brandId, 'fin-amt' + st.seq) × 1200001)`（¥80万–¥200万，
  `RIVAL_FIN_MIN = 800000`、`RIVAL_FIN_MAX = 2000000`，稿未给数）。
- 渠道：`rivalRand(day, brandId, 'fin-kind' + st.seq) < 0.5` 为「增发新股」，否则为「发公司债」——**只写进 log 文本**，
  不建对手负债表、不进 `GAME_LOAN`、不碰玩家公司任何账（裁决见 §8 C6）。
- 生效（当日，`_rivalDayTickOne` 步骤 4）：`brand.cash += amount`；
  `brand.nextActDay = min(brand.nextActDay, day + 3)`（`RIVAL_FIN_ACCEL_DAYS = 3`：融到钱后 3 天内必有下一动作的资格，
  下游开店/促销/挖角/抢点仍各自过闸门——融资本身不直接开店，只放宽频率闸门）；
  `brand.lastFinanceDay = day`；`st.lastFinanceDay = day`；
  `settleLog` 记 `{kind:'finance', amount:+amount, text: brandName + '融资入账'}`；
  写 `finance` log（§3.4），发 `EVENTS 🆚`（`rivalEvent`）。
- 对资本稿 §9.2 的影响：对手财报营收代理 = 门店数 × 单店营收基数（`quality / priceIdx` 推），**不读 `cash`**，
  故融资不改变对手股财报与价值锚；融资只通过资本事件口（§6）影响股价。

### 3.4 `st.log` kind 与 text 句式

| kind | 写入时点 | text 句式 |
|---|---|---|
| `finance` | 融资日 | `{brand}刚融到一笔 ¥{amount}（{增发新股/发公司债}），手头一下宽裕了，接下来动作会多起来`（金额按 `toLocaleString` 千分位） |

---

## 4. 新品（dish）

> 分两子项。(A) 对手自主上新菜（`dish-launch`，v2.11 新增随机动作）。
> (B) 模仿我方爆款（`dish-imitate`）：触发与衰退已由菜品稿 §6 定死并在 `dish/dishes.js dishImitationScan` 落地（v2.2），
> 爆款满 12 天（`DISH_IMITATE_DAYS`）→ `rivalHits` 记一条 + 菜上记 `imitatedDay` + 菜品域 log；
> v2.11 只补**缺失的一环**：同一天向 rivals `st.log` 写一条 `dish-imitate`，否则资本市场永远看不到模仿事件。
> 两子项共用 §6 的资本映射，但 `kind` 不同、冷却分开算。

### 4.1 状态形状

- rivals 域新增 `st.dishActive` 数组（种子 `[]`，老档补齐 `[]`），条目：
  ```js
  {id:'dish' + seq, brandId, dishName, cat, startDay, endDay}  // endDay = startDay + 13（含首尾共 14 天）
  ```
- 品牌字段新增 `brand.lastDishDay`（初值 `seedDay - 999`）。
- 菜品域 `rivalHits` 条目沿用现行形状 `{id, dishId（仿品时为我方菜 id，自主上新时为 null）, dishName, rivalName, rivalId, cat, sinceDay, heat, copiedByUs:false}`（`dishes.js:1020`）。

### 4.2 (A) 自主上新菜 `dish-launch`

- 触发：`day >= st.unlock.dish`（新档 244，老档种子日 +7，与促销同档）；
  品牌 `stance === '进攻'`；`day - brand.lastDishDay >= 25`（`RIVAL_DISH_COOLDOWN = 25`）；
  `rivalRand(day, brandId, 'dish') < RIVAL_DISH_CHANCE`（初值 `0.10`）。
- 菜名：按品牌从以下名池确定性取（`rivalRand(day, brandId, 'dish-name' + st.seq)` 轮询）——稿未给数，v2.11 规格定值：
  粤陈记 `['白切清远鸡', '豉汁蒸排骨', '陈皮红豆沙']`；味先生 `['双拼卤肉饭', '香辣鸡腿堡', '酸菜鱼米线']`；
  老广记 `['老火靓汤套餐', '豉油皇炒面', '虾饺皇']`；点都德式茶楼 `['流沙奶黄包', '红米肠粉', '及第粥']`。
- 品类映射（裁决见 §8 C7）：品牌 `kind`（粤菜/快餐/茶楼）不是门店 `kind`（`STORE_KINDS` 八种），
  本规格定死映射 `RIVAL_DISH_KIND_MAP = {粤菜:['粉面','米线','面馆'], 快餐:['快餐'], 茶楼:['茶饮','烘焙']}`。
- 真实影响（需求侧，14 天）：
  1. `rivalPressureParts` 增加 `kind:'dish'` 来源：进行中（`startDay <= day <= endDay`）的对手新菜，
     对**广州我方门店**中 `kind ∈ 映射表` 的店，系数 `0.95`（`RIVAL_DISH_FACTOR`，稿未给数）；
     多道新菜同店连乘；仍受单店下限 `RIVAL_FACTOR_FLOOR 0.72` 约束；`note` 为 `'{dishName}刚上市，不少客人跑去尝鲜'`。
  2. 写 `rivalHits` 一条（`typeof dishState` 守卫；菜品模块缺席时跳过此步，只做 1 与 log）：
     `heat = 6 + floor(rivalRand(day, brandId, 'dish-heat' + st.seq) × 3)`（6–8）。
  3. 写 `dish-launch` log（§4.4），发 `EVENTS 🆚`。
  4. 到期（`day > endDay`）在步骤 1.5 静默清理出 `st.dishActive`，**不写 log**（到期不是新闻）。
- 不碰口碑：新菜压力只走 `rivalPressureFactor`（需求侧），不写 customers 域 `rep / pending`（口碑稿 §7.1 铁律，裁决见 §8 C8）。

### 4.3 (B) 模仿桥接 `dish-imitate`

- 在 `dish/dishes.js dishImitationScan` 内，`st.rivalHits.push(hit); dish.imitatedDay = day;` 之后加一段
  `typeof` 守卫调用（不得改 `dishImitationScan` 的触发、计时与 `rivalHits` 写入本身）：
  ```js
  try { if (typeof rivalState === 'function' && typeof rivalLog === 'function') {
    var _rst = rivalState();
    rivalLog(_rst, brand.id, 'dish-imitate', '「' + brand.name + '」也上了同款的「' + dish.name + '」，这道菜的风头要被分走了。', day);
  } } catch (e) {}
  ```
- 文本与菜品域 `st.log` 现有句式逐字一致（`dishes.js:1027`），资本市场转发时同一句话只出现一次。
- 仿品的门店侧表现与衰退：菜品侧已定（爆款加成 5 天内衰减一半，满 10 天转衰退，`DISH_IMITATE_DAYS / DISH_IMITATED_DECLINE_DAYS`），
  竞争侧**不再给仿品另加压力系数**（不得双算，裁决见 §8 C2）。
- 若 rivals 域缺席（`rivalState()` 抛错），守卫吞掉，模仿本身不受影响。

### 4.4 `st.log` kind 与 text 句式

| kind | 写入时点 | text 句式 |
|---|---|---|
| `dish-launch` | 上新日 | `{brand}上了新菜「{dishName}」，不少老客跑去尝鲜` |
| `dish-imitate` | 模仿日（爆款满 12 天当天） | `「{brand}」也上了同款的「{dishName}」，这道菜的风头要被分走了。`（与菜品域 log 逐字一致） |

---

## 5. 玩家应对（每类至少一个入口，全部接 §0.4 现有框架）

### 5.1 挖角应对

| # | 应对 | 入口位置 | 成本 | 数值效果（进模拟的口径） | 冷却 |
|---|---|---|---|---|---|
| R1 | 挽留加薪 | 人才总览离职风险卡 / 员工档案（现行 `data-raise`，`newAppr('薪资调整', …, amt = round(月薪×10%), …)`，`ap.empId / ap.raiseAmt`） | 加薪额/月（审批执行后按月发薪口径走现行薪资） | 执行即 `salary += raiseAmt`、`risk='低'`（`appr.js:103` 现行钩子）；结算日 §1.5 第 1 条用**现月薪**重算放弃线——加薪够大即触发 `poach-giveup`，加薪不够则进入去留判定（`offerMonthly > 现月薪 × 1.15` 更难满足） | 无（走现行审批流） |
| R2 | 面谈挽留 | 人才总览 `data-risk`（现行，`talentTalkRetain`） | ¥0 | `risk='低'`；`workload = max(80, workload − 25)`；`stress = max(5, stress − TALENT_TALK_STRESS_DROP)`（`TALENT_TALK_STRESS_DROP = 25`，talent.js 参数区具名常量）→ `computeIntent` 里的 `stress × 0.5` 项直降约 12.5，结算日去留判定 `intent >= 50` 更难达到；负荷下降另使决策期内压力每天 −3.6、满意度向 65 回升，意愿 67 的员工面谈后 3 天约到 46 → `poach-fail` | 无 |
| R3 | 晋升挽留 | 人才页「管理层与继任」任免（现行） | 岗位变动，无现金成本 | 现行任免效果（`potential`/满意度口径改善）→ `computeIntent` 下降；同 R2 作用于结算日判定 | 无 |

- 应对建议：`rivalSuggestions()` 增加 poach 条：标题 `{name}被{brand}盯上了，还剩 {daysLeft} 天`，
  文案 `可以谈一次加薪把人留住，也可以先面谈看看他怎么想`，按钮 `去看员工`，直达 `openProfile(empId)`（现行全局函数）。
- 挖角标记显示（`talent.js`）：`emp.poachMark` 存在时，员工档案表该行姓名后与人才总览离职风险卡中加 pill
  `有同行接触 · 还剩 N 天`（`N = deadlineDay − 当日`）；标记随结算删除。

### 5.2 抢点应对

| # | 应对 | 入口位置 | 成本 | 数值效果（进模拟的口径） | 冷却 |
|---|---|---|---|---|---|
| R1 | 抢先立项 | 选址评估行现行「立项签约」按钮（`hq.js expops data-exp-site`，现行 `newAppr('门店选址', …, 116000, …)`） | 点击时 ¥0（¥116,000 为选址立项审批金额，走现行审批，不在点击时扣款） | 点击当场 `siteWatch[index].state = '已保住'`，写 `site-lost` log，对手退出；`siteSeen[index] = day`（15 天内不再被盯）；后续审批/计划走现行流程不变 | 无 |
| R2 | 定金锁点 | 同行新增按钮「付定金锁点」（`hq.js expops`，仅盯梢中的行显示；已锁过的不再显示） | 点位月租 × 20%（`RIVAL_SITE_LOCK_PCT = 0.20`），走 `GAME.mut.money.spend`；月租取 `BIZ.sites[i][3]` 字符串去 `¥,` 后解析；现金不足 → toast 提示、状态不变、不写 log | `deadlineDay += 30`（`RIVAL_SITE_LOCK_DAYS = 30`），`lockedUntil = day + 30`，倒计时冻结 30 天；到期结算时若 `day <= lockedUntil` 视为仍在锁定期，不结算（锁期内到期日顺延判断：结算条件改为 `day >= deadlineDay`，`deadlineDay` 已含 +30 天）；写 `site-locked` log | 每条盯梢仅一次 |
| R3 | 换点（不做） | 无操作 | ¥0 | 到期点位被拿下并补新点（§2.4）；时间成本 | — |

- 盯梢标记显示（`hq.js expops`）：盯梢中的行在评分旁加 `「{brand}已在接触 · 还剩 N 天」`，到期结算/保住/锁点后标记随状态消失；
  锁点按钮与立项按钮同行并列。

### 5.3 融资应对

| # | 应对 | 入口位置 | 成本 | 数值效果（进模拟的口径） | 冷却 |
|---|---|---|---|---|---|
| R1 | 买对手股票对冲 | 资本市场中心该品牌个股页（现行 `capPlaceOrder`，资本稿 §9.2 明许「玩家可以买对手股票对冲竞争损失」） | 买入金额 + 现行费用（佣金 0.025% 最低 ¥5、印花税仅卖出 0.05%、过户费 0.001%） | 融资事件冲击（§6，`rivalFinance [0.03, 0.06]`，次一交易日）计入该股日线，玩家持仓市值随之变动；盈亏走现行清算口径 | 无 |
| R2 | 趁对方钱还没花出去抢先扩张/抢点 | 扩张管线 `createPlan` / 选址评估立项（现行） | 现行投资/审批成本 | 融资只放宽对手频率闸门（`nextActDay ≤ day+3`），不直接产生门店；玩家抢先落子仍按现行扩张/抢点规则结算 | 无 |

- 应对建议：`rivalSuggestions()` 不给融资加常驻建议（瞬时事件无进行中状态）；融资只出现在竞品情报动态列表与市场新闻里，
  市场新闻文案即 `finance` log 原文转发。

### 5.4 新品应对

| # | 应对 | 入口位置 | 成本 | 数值效果（进模拟的口径） | 冷却 |
|---|---|---|---|---|---|
| R1 | 跟学对手新菜 | 菜品研发页「对手爆款」列表 `rivalHits` 行「跟学」（现行 `dishCopyHit`，菜品稿 §6） | 同档自研预算 70%、周期 60% | 成品品质上限 −8，无新品期（上架即「稳定」）；跟学菜上市后走现行菜单系数（爆款拉动/新鲜感按自家菜规则算） | 无（走现行研发管线） |
| R2 | 推自家新菜 / 营销活动对冲 | 菜品研发立项（现行）/ 营销页新建活动（现行，`SIM._mktBoostUntil` +8% 14 天） | 现行研发预算 / 活动预算 | 新菜走现行研发-试卖-上架链；活动期全场客流 +8%，与新菜压力 0.95 对冲 | 无 |

- 应对建议：`rivalSuggestions()` 增加 dish 条：标题 `{brand}新菜「{dishName}」上了，还剩 {daysLeft} 天热乎劲`，
  文案 `可以跟学这道菜，也可以给自家门店做一轮活动顶回去`，按钮 `去看菜品`，直达菜品研发页；
  跟学入口在 `rivalHits` 行已有，情报卡不重复造按钮。

---

## 6. 资本事件映射（`capEventDaily` 第④段扩展，v2.10 定案框架不动）

| rivals `log.kind` | 冲击带（新增 `CAP_PARAMS.shockBands`） | 新闻 | 冷却 |
|---|---|---|---|
| `poach-start` | —（只发新闻，不给冲击：接触未定价） | 转发原文，传对手股代码 | — |
| `poach-done` | `rivalPoach [0.01, 0.03]`（对手得了人，利好其股价） | 转发原文 | 品牌+kind，5 交易日 |
| `poach-fail` | —（只发新闻） | 转发原文 | — |
| `poach-giveup` | —（只发新闻） | 转发原文 | — |
| `site-watch` | —（只发新闻） | 转发原文 | — |
| `site-taken` | `rivalSite [0.02, 0.04]`（对手拿下好点位，利好其股价） | 转发原文 | 品牌+kind，5 交易日 |
| `site-lost` | —（只发新闻） | 转发原文 | — |
| `site-locked` | 不消费（玩家动作；进 `else continue` 名单，并在 §④ 注释里写明） | 不转发 | — |
| `finance` | `rivalFinance [0.03, 0.06]`（融到钱，利好其股价） | 转发原文 | 品牌+kind，5 交易日 |
| `dish-launch` | `rivalDish [0.01, 0.04]`（新菜上市，利好其股价） | 转发原文 | 品牌+kind，5 交易日 |
| `dish-imitate` | `rivalDish [0.01, 0.04]`（与 `dish-launch` 共用同一带；kind 不同，冷却分开算） | 转发原文 | 品牌+kind，5 交易日 |

- 不动项：滞后一日消费 `(水位, 当日)`、水位 `st._evtRivalDay` 前移、冲击写次一交易日、`_capAddShock` 取和钳制、
  冷却键 `st._evtLast.rival[brandId][kind]`、新闻逐条转发（不受冷却拦）。
- 时序示例：D 日挖走写 `poach-done` → D+1 日 `capEventDaily` 消费 → 冲击写 D+1 的次一交易日。
  快进多日时 §④ 逐日消费，不得跳日；同一 `kind` 5 交易日内重复触发只取第一次冲击、新闻照转。
- `CAP_PARAMS.shockBands` 新增四项（初值见上表）；`CAP_PARAMS.event` 不新增参数，复用 `rivalCooldownDays = 5`。

---

## 7. 参数集中表

### 7.1 rivals 侧（`competition/rivals.js` 参数区，沿用现行 `RIVAL_*` 全局常量写法，不另建对象）

| 参数名 | 初值 | 出处 |
|---|---|---|
| `RIVAL_POACH_CHANCE` | `0.12` | 稿未给数，v2.11 定值 |
| `RIVAL_POACH_INTENT_MIN` | `45` | 竞争稿 §3.3 |
| `RIVAL_POACH_ABILITY_MIN` | `78` | 竞争稿 §3.3 |
| `RIVAL_POACH_PERF_MIN` | `88` | 竞争稿 §3.3「perf 前列」定死 |
| `RIVAL_POACH_DECISION_DAYS` | `3` | 竞争稿 §3.3 |
| `RIVAL_POACH_MAX_ACTIVE` | `2` | 竞争稿 §3.3 / §7 |
| `RIVAL_POACH_BRAND_COOLDOWN` | `30` | 竞争稿 §3.3 |
| `RIVAL_POACH_EMP_COOLDOWN` | `60` | 竞争稿 §3.3 |
| `RIVAL_POACH_OFFER_MIN` / `RIVAL_POACH_OFFER_MAX` | `1.2` / `1.4` | 竞争稿 §3.3 |
| `RIVAL_POACH_LEAVE_OFFER_MIN` | `1.15` | 稿未给数，v2.11 定值 |
| `RIVAL_POACH_LEAVE_INTENT_MIN` | `50` | 稿未给数，v2.11 定值 |
| `RIVAL_POACH_BUDGET_PCT` | `0.08` | 竞争稿 §3.3 |
| `RIVAL_POACH_CONTACT_COST` | `5000` | 稿未给数，v2.11 定值 |
| `RIVAL_POACH_HEADHUNT_PCT` | `0.15` | 竞争稿 §3.3 |
| `RIVAL_POACH_MGR_HEALTH_MIN` | `80` | 竞争稿 §3.3「健康高、生意好」定死 |
| `RIVAL_POACH_MGR_STORE_HEALTH_HIT` | `3` | 竞争稿 §3.3 |
| `RIVAL_SITE_SCORE_MIN` | `85` | 竞争稿 §3.4 |
| `RIVAL_SITE_IDLE_DAYS` | `15` | 竞争稿 §3.4 |
| `RIVAL_SITE_DEADLINE_DAYS` | `10` | 竞争稿 §3.4 |
| `RIVAL_SITE_CHANCE` | `0.15` | 稿未给数，v2.11 定值 |
| `RIVAL_SITE_MAX_ACTIVE` | `1` | 竞争稿 §3.4 / §7 |
| `RIVAL_SITE_BRAND_COOLDOWN` | `20` | 竞争稿 §3.4 |
| `RIVAL_SITE_BRAND_ORDER` | `['laoguang', 'yuechen']` | 竞争稿 §3.4 |
| `RIVAL_SITE_LOCK_DAYS` | `30` | 竞争稿 §3.4 |
| `RIVAL_SITE_LOCK_PCT` | `0.20` | 竞争稿 §3.4 |
| `RIVAL_SITE_REPL_SCORE_MIN` / `RIVAL_SITE_REPL_SCORE_MAX` | `72` / `84` | 稿未给数，v2.11 定值 |
| `RIVAL_FIN_CHANCE` | `0.08` | 稿未给数，v2.11 定值 |
| `RIVAL_FIN_MIN` / `RIVAL_FIN_MAX` | `800000` / `2000000` | 稿未给数，v2.11 定值 |
| `RIVAL_FIN_CASH_MAX` | `2000000` | 稿未给数，v2.11 定值 |
| `RIVAL_FIN_BRAND_COOLDOWN` | `60` | 稿未给数，v2.11 定值 |
| `RIVAL_FIN_GLOBAL_COOLDOWN` | `30` | 稿未给数，v2.11 定值 |
| `RIVAL_FIN_ACCEL_DAYS` | `3` | 稿未给数，v2.11 定值 |
| `RIVAL_DISH_CHANCE` | `0.10` | 稿未给数，v2.11 定值 |
| `RIVAL_DISH_COOLDOWN` | `25` | 稿未给数，v2.11 定值 |
| `RIVAL_DISH_DAYS` | `14` | 稿未给数，v2.11 定值 |
| `RIVAL_DISH_FACTOR` | `0.95` | 稿未给数，v2.11 定值 |
| `RIVAL_DISH_HEAT_MIN` / `RIVAL_DISH_HEAT_MAX` | `6` / `8` | 稿未给数，v2.11 定值 |
| `RIVAL_DISH_KIND_MAP` | `{粤菜:['粉面','米线','面馆'], 快餐:['快餐'], 茶楼:['茶饮','烘焙']}` | 稿未给数，v2.11 定值 |
| `RIVAL_DISH_NAME_POOL` | 见 §4.2（每品牌 3 道） | 稿未给数，v2.11 定值 |

### 7.2 capital 侧（`capital/capital.js CAP_PARAMS`，沿用现行对象写法）

| 位置 | 参数名 | 初值 |
|---|---|---|
| `CAP_PARAMS.shockBands` 新增 | `rivalPoach` | `[0.01, 0.03]` |
| `CAP_PARAMS.shockBands` 新增 | `rivalSite` | `[0.02, 0.04]` |
| `CAP_PARAMS.shockBands` 新增 | `rivalFinance` | `[0.03, 0.06]` |
| `CAP_PARAMS.shockBands` 新增 | `rivalDish` | `[0.01, 0.04]` |
| `CAP_PARAMS.event` | `rivalCooldownDays` | `5`（已存在，复用，不改值） |

### 7.3 梯次开放（`rivalUnlockFor` 扩展；`RIVAL_UNLOCK_GAP_DAYS = 7` 不变）

- 新档：`{promo: 244, open: 251, site: 251, poach: 258, finance: 251, dish: 244}`。
- 老档（种子日已过开局排期）：`promo = seedDay + 7`，`dish = seedDay + 7`，`open = site = finance = seedDay + 14`，`poach = seedDay + 21`。
- 现行值 `promo / open / site / poach` 一字不改；只追加两档。

### 7.4 日推进接线（`rivals.js _rivalDayTickOne`，现行步骤不动，只插两处）

- 现行顺序：0) 守势判定 → 1) 筹备推进开业 → 2) 促销烧钱与到期 → 3) 对手日结 → 4) 发起新动作 → 5) 重算压力 + 回写。
- 新增 **步骤 1.5（到期结算）**，插在 1) 之后、2) 之前：① 挖角 `deadlineDay` 到期结算（§1.5）；
  ② 抢点 `deadlineDay` 到期结算（§2.4）；③ 过期新菜清理出 `st.dishActive`（§4.2）。
- 步骤 4) 扩展发起顺序（按此顺序，任一动作成功即占 `RIVAL_MAX_ACTIVE` 名额，后续动作重算名额）：
  4a 促销（现行）→ 4b 开店（现行）→ 4c 挖角 → 4d 抢点 → 4e 融资 → 4f 新菜。
  其中 4b 增加一条闸门：该品牌有进行中抢点盯梢时不另起贴身开店（保证 §2.4 拿下后筹备位空着）。
- `_rivalActiveCount(st)` 扩展计数：筹备中门店 + 进行中促销 + 进行中挖角（`state === '进行中'`）+ 盯梢中点位；
  融资（瞬时）与新菜（压力项非动作位）**不计入**；上限仍为 `RIVAL_MAX_ACTIVE = 3`。
- `rivalPressureParts` 增加 `kind:'dish'` 来源（§4.2）；其余系数来源不动；`rivalRecomputePressure` 不动。
- `rivalActiveActions()` 增加 `poach / site / dish` 三种条目（`finance` 不进）；`rivalSuggestions()` 增加 `poach / site / dish` 三条建议；
  `rivalIntelData / rivalCityData` 形状不动（`log` 透传新 kind 即可）。
- `GAME.mut.rivals`：`poachStart / poachResolve / watchSite / takeSite / lockSite` 由守卫换成真实现（签名沿用现行守卫名；
  `poachStart(brandId, opts)`、`poachResolve(poachId)`、`watchSite(siteIndex, brandId)`、`takeSite(siteIndex)`、`lockSite(siteIndex)`，
  内部调同名内部函数）；`RIVALS` 命名空间同步导出。
- 确定性：全部随机走 `rivalRand(day, brandId, salt)`（种子 = `st.rngSeed + hash(day|brand|salt)`），
  禁用 `Math.random / Date.now`；快进逐日补跑（现行 `while (st._day < day)`）覆盖新动作，不得跳日。

---

## 8. 「不做」清单

1. 不编造无 log 的动作：本规格补的是 log 本身——四类动作的每一条资本消费都以 `st.log` 当日条目为准；
   `capEventDaily` 不得直接读 rivals 当前态（如 `brand.cash`、进行中动作）做历史重演输入。
2. 玩家公司未上市：`st.ipo` 恒 `null`；对手融资与玩家 IPO 无关，不得碰 IPO 流程、股权结构、注册资本。
3. 不改数值口径：`AVG_TICKET = 33`、`priceFactor` 四档与弹性、促销公式（§5 定案口径）、距离分档、
   单店系数下限 0.72、`RIVAL_MAX_ACTIVE = 3`、现有 `unlock` 四档值、现有 `shockBands` 四项值、
   `RIVAL_DEFENSIVE_CASH 350,000`、`RIVAL_LOG_CAP 120`、`settleLog` 上限 400。
4. 不改存档格式：`TWIN_SAVE_FORMAT` 保持 1，`twin_save_v1` 键不变；只做加法字段，
   全部经 `rivalState()` 种子与老档补齐（`poach / siteWatch / siteSeen / dishActive / lastFinanceDay / lastPoachDay / lastSiteDay / lastDishDay`，
   以及 `unlock.finance / unlock.dish`）；`BIZ.sites` 与 `BIZ.rivals` 不进存档（展示层，读档重建）。
5. 不碰 `twin.html`；不新增面板；新 UI 只进现有四处：竞品情报（动态列表 + 应对建议）、
   员工档案/人才总览（挖角标记）、选址评估行（盯梢标记 + 锁点按钮）、菜品研发对手爆款列表（已有）。
6. 不做：对手跨城市开店（仍只落广州实体店）；玩家反挖对手员工；对手破产/退市/被收购；
   对手融资建负债表或进 `GAME_LOAN`；新菜碰口碑 `rep`；挖角改员工 `satisfaction`；
   抢点改 `createPlan` 扩张管线本身；仿品另加门店压力（菜品侧衰退已算一次，不得双算）。
7. 不做：`dish-imitate` 的 rivals 侧压力系数；`site-locked` 的资本消费；`poach-start / site-watch` 的股价冲击。

---

## 9. 测试清单

新文件 `sandbox/tests/unit/competition-v211.test.js`（挖角/抢点/融资/新品 rivals 侧）；
扩展 `sandbox/tests/unit/capital-rival-events.test.js`（§6 映射）。
沿用现行 harness（`vm` 沙箱加载 `rivals.js / capital.js`，`rivalRand` 确定性种子）。

### 9.1 挖角（每类 ≥2 断言点，下同）

1. 触发：强制 `rivalRand` 命中且目标池非空时 `poachStart` 返回条目，`state === '进行中'`，`deadlineDay = startDay + 3`，
   `offerPct ∈ [1.2, 1.4]`，`offerMonthly = round(salaryAtStart × offerPct)`；`st.log` 有 `poach-start`，text 含员工名与 `高{pct}%`。
2. 闸门：观察期内（`day < unlock.poach`）`poachStart` 返回 null；进行中已达 2 条时第三条返回 null；
   同一品牌 30 天内第二次返回 null；同一人 60 天内第二次返回 null；`cash` 不够接触成本 + 猎头预估时返回 null。
3. 结算-挖走：到期日 `computeIntent >= 50` 且 `offerMonthly > 现月薪 × 1.15` 时，`empLeave` 被调（`EMP` 里无此人），
   `state === '已挖走'`，`brand.cash` 减少 `round(offerMonthly × 12 × 0.15)`，log 有 `poach-done`；
   店长被挖走时其门店 `health − 3`，且 `XTASK` 队首有补招任务。
4. 结算-放弃：决策期内执行加薪审批（`salary += raiseAmt`）使 `现月薪 × 1.2 × 12 > cash × 0.08` 时，
   到期结算为 `poach-giveup`，只扣 ¥5,000 接触成本，员工仍在。
5. 结算-未挖动：意愿 67 的员工先真实面谈（`talentTalkRetain`：`risk='低'`、`workload − 25`、`stress − 25`），再经 3 天真实日推进（逐日与快进两路：每天 `lifeDayTick` 漂移 + `rivalDayTick`），结算日意愿约 46（< 50）时到期为 `poach-fail`，扣 ¥5,000，员工仍在，`poachMark` 已删；对照：同条件不面谈，结算日意愿仍 ≥ 50，到期为 `poach-done`。
6. 应对生效：挽留加薪审批执行后 `salary` 与 `risk='低'` 均符合现行钩子；`rivalSuggestions()` 在挖角进行中有 poach 建议，
   按钮目标为该员工档案。
7. 快进一致：逐日推进 10 天与一次快进 10 天，`st.poach`、`st.log`、`brand.cash` 逐项相等。

### 9.2 抢点

1. 触发：91 分点位静置 15 天后 `watchSite` 成功，`deadlineDay = startDay + 10`，log 有 `site-watch`；
   84 分及以下点位 `watchSite` 返回 null；观察期内返回 null；同时盯梢已达 1 个时第二个返回 null。
2. 立项保住：倒计时内调立项入口后 `state === '已保住'`，log 有 `site-lost`，`siteSeen[index]` 重置为当日，
   该点位 15 天内不再被盯。
3. 锁点：`lockSite` 扣款 = 月租 × 20%（`GAME.mut.money.spend` 被调且金额精确），`deadlineDay + 30`，
   第二次 `lockSite` 同一条盯梢返回 false 且不扣款；现金不足时返回 false 且 `deadlineDay` 不变。
4. 被拿下：到期无动作时 `BIZ.sites` 原行被移除、末尾补新行（新行评分 ∈ [72, 84]、字段齐全），
   log 有 `site-taken`，对手在该商圈进入筹备（`rivalOpenStore` 被调或 `stores` 里有筹备中店），
   且本次开店绕过了 25 天间隔（`lastOpenDay` 为当日之前仍成功）。
5. 快进一致：逐日与快进 10 天，`BIZ.sites` 行数、补点内容、`siteWatch`、`st.log` 逐项相等。

### 9.3 融资

1. 触发：`cash < 2,000,000` 且冷却期满时 `rivalRand` 命中即融资，`brand.cash` 增加额 ∈ [800000, 2000000]，
   `nextActDay <= day + 3`，`settleLog` 有 `finance` 正数条目，log 有 `finance`（文本含金额与「增发新股/发公司债」之一）。
2. 闸门：`cash >= 2,000,000` 时不融资；同一品牌 60 天内第二次不融资；全场 30 天内第二次不融资；
   观察期内（`day < unlock.finance`）不融资。
3. 隔离：融资后 `GAME.state.money.cash`、`GAME_LOAN`、`st.ipo` 均不变；对手财报锚（`capFinQuarter` 营收代理）不受 `cash` 影响。
4. 快进一致：逐日与快进 30 天，`brand.cash` 与 `st.log` 中 `finance` 条数相等。

### 9.4 新品

1. 自主上新：触发后 `st.dishActive` 有 14 天条目，`rivalPressureParts` 对映射品类门店多出 `kind:'dish', factor:0.95`，
   非映射品类门店无此来源；`rivalHits` 有对应条目（`heat ∈ [6, 8]`，`copiedByUs === false`）；log 有 `dish-launch`。
2. 到期：`endDay` 过后 `st.dishActive` 清理，压力来源消失，`st.log` 不新增条目。
3. 模仿桥接：我方菜 `stage === '爆款'` 且 `day − hotDay >= 12` 时，`dishImitationScan` 后 rivals `st.log` 有且仅有一条
   `dish-imitate`（文本与菜品域 log 逐字一致），`dish.imitatedDay` 已记，`rivalHits` 不重复（旧档已有记录时只补 `imitatedDay`）。
4. 口碑隔离：新菜进行期间 customers 域 `rep / pending` 无新增条目（只走需求侧压力）。
5. 跟学：`rivalHits` 新菜可跟学，跟学立项预算/周期符合菜品稿 §6（70% / 60%），成品品质上限 −8。
6. 快进一致：逐日与快进 20 天，`st.dishActive`、`rivalHits`、`st.log` 逐项相等。

### 9.5 资本映射（扩展 `capital-rival-events.test.js`）

1. 每类新 kind 各一条：往 `rivalState().log` 压入 `{day, brandId, kind, text}` 后跑 `capEventDaily`，
   `poach-done → rivalPoach [0.01, 0.03]`、`site-taken → rivalSite [0.02, 0.04]`、
   `finance → rivalFinance [0.03, 0.06]`、`dish-launch / dish-imitate → rivalDish [0.01, 0.04]`，
   冲击写在该品牌自己股的次一交易日 `finShock`，其余品牌股无冲击。
2. 只发新闻类：`poach-start / poach-fail / poach-giveup / site-watch / site-lost` 只进 `marketNews`（转发原文 + 对手股代码），无 `finShock`；
   `site-locked` 既无冲击也无新闻。
3. 冷却：同一品牌同一 kind 5 交易日内两条，只第一条产生冲击，第二条只有新闻；5 交易日后第三条恢复冲击。
4. 滞后与水位：D 日 log 在 D 日 `capEventDaily` 不消费，在 D+1 日消费；重复跑同一日 `capEventDaily` 不重复写冲击、不重复发新闻。
5. 快进一致：逐日跑 10 天与一次快进 10 天，`marketNews` 与各股 `finShock` 逐项相等。

### 9.6 必须同步改的旧测试（不是新断言，是既有断言随规格失效）

- `tests/unit/competition-invariants.test.js:343-345`：`unlock` 精确相等断言须加上 `finance: 251, dish: 244`
  （新档）与老档对应值（`finance: seedDay + 14, dish: seedDay + 7`）。
- 同文件约 `:498`「二/三期守卫未启用」：`poachStart / watchSite` 恒 null 的断言须删除（v2.11 已实现），
  改为 §9.1/§9.2 的触发断言；推进 60 天 `poach` 恒空 / `siteWatch` 恒空的断言同步删除。

---

## 10. 口径冲突裁决（有冲突按设计稿裁决，依据写清）

- **C1 融资/自主新菜无竞争稿触发口径**：竞争稿 §3 只定义开店/促销/挖角/抢点。裁决：融资与自主新菜的触发、金额、效果均为本规格定值
  （§3、§4.2，标「稿未给数」），不冒充设计稿口径；唯一稿依据是资本稿 §9.2（对手为上市公司）与菜品稿 §6（新菜咬合方向）。
- **C2 模仿的双算风险**：菜品稿 §6 定死模仿后「菜品侧 5 天衰减一半爆款加成、满 10 天转衰退」，并言明「competition 域负责对手门店侧的表现」。
  裁决：v2.11 只补 rivals log + 资本消费（§4.3），不给仿品另加门店压力系数；仿品的经营影响只在菜品侧算一次。
- **C3 抢点「静置 15 天」无字段**：`BIZ.sites` 无上架日期字段，无法算真实静置天数。裁决：闲置时钟以 `st.siteSeen[index]` 为准，
  种子日记为种子日（新档即第 214 天，老档即种子日）；老档点位不追溯种子日之前的静置，避免更新当天立刻被盯。
- **C4 店长 `computeIntent` 回退带宽**：店长 `emp.dept` 为店名，`DEPT_POS` 查不到，走现行 `'¥7–9k'` 回退。
  裁决：用 `computeIntent` 原样，不另造店长意愿公式；此为已知口径，测试按回退带宽断言。
- **C5 选址立项的判定点**：现行 `hq.js expops` 点击立项只建审批（`newAppr('门店选址', …, 116000, …)`），不直接 `createPlan`。
  裁决：保住点位的判定点 = 点击立项（审批创建即保住，§2.4），不等审批执行；后续计划走现行流程。
- **C6 融资渠道与负债**：资本稿未给对手融资的负债口径，且对手无负债表。裁决：渠道只写进 log 文本（增发/发债二选一），
  不建对手负债表、不进 `GAME_LOAN`、不碰玩家公司账；对手财报营收代理不读 `cash`，融资不污染财报与价值锚。
- **C7 新菜品类映射**：品牌 `kind`（粤菜/快餐/茶楼）与门店 `kind`（`STORE_KINDS` 八种）无对应表，直接按品类算压力会使粤菜/茶楼永远压不到店。
  裁决：按 §4.2 `RIVAL_DISH_KIND_MAP` 定死映射（粤菜→粉面/米线/面馆，快餐→快餐，茶楼→茶饮/烘焙），本规格定值。
- **C8 新菜与口碑**：口碑稿 §7.1 铁律「对手动作不伤口碑、只伤份额」，§7.3「任何一次事件只在它自己的链上记一笔账」。
  裁决：新菜压力只走 `rivalPressureFactor`（需求侧），不写 customers 域；`dish-imitate` 同理。
- **C9 「perf 前列」未量化**：竞争稿 §3.3 只写「perf 前列」。裁决：定死 `perf >= 88`（与晋升门槛 85 同量级、高一档，见 §1.3）。
- **C10 补点无生成器**：竞争稿 §3.4 只说「沿用现有 sites 的字段口径」，现行代码无候选库生成器。裁决：按 §2.4 公式确定性生成，
  商圈取 `PLAN_CITIES['广州']` 未用项，评分恒 72–84（不立刻再被盯）。
- **C11 挖角结算判定未量化**：竞争稿 §3.3 只写「按对手出价 vs 现薪酬 + 满意度 + 意愿判定去留」，无阈值。
  裁决：按 §1.5 定死两步判定——先算放弃线（年化出价 > cash 8%），再算去留（`offerMonthly > 现月薪 × 1.15` 且 `intent >= 50`）。
