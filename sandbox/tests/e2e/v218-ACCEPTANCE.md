# v2.18 验收清单（测试组 · 基线复核 + 验收准备）

> 状态：骨架。基线数字以本轮实测为准（见 §0），不采信口头数字。
> 约束：只读 + 跑测试 + 写测试骨架；不改生产代码与既有测试断言。

## §0 v2.17 基线（实测，twin-repo，线上 md5 `d06efd4938cd0750e1d6e4c9b4bc0f1c`）

| 测试 | 命令 | 实测结果 | 未过项 |
|---|---|---|---|
| mobile-verify（twin-repo 8898） | `MOBILE_URL=http://127.0.0.1:8898/mobile.html node tests/e2e/mobile-verify.mjs` | **90/93 通过**；日志 `/tmp/v218-baseline-mobile-verify.log`；脚本自身 exit 1（未通过）；console error 0 条，无害噪音 0 条 | 3 项，全是经营分析：损益总览 / 成本中心 / 城市市场页签；pageerror **4 条，全为 `secMonthPL is not defined`**（主屏 3 条 + 932×430 复核 1 条）。其余全过：门店表 8 行、搜索「广州」2 行、跨端存档双向 9 家、设置页版本 v2.17、932×430 9/9、竖屏提示 |
| test-all.sh（Vitest + 防漂移 + 冒烟） | `cd sandbox && ./test-all.sh` | **Vitest 1125 通过 / 2 失败 / 1 预期失败 / 10 todo**（共 1138；文件 71 过 / 1 失败 / 2 跳过，共 74）；**防漂移 7 段全绿**；**冒烟 15/15**，零 pageerror、零 console error；test-all 汇总 vitest 1 / drift 0 / e2e 0 → 总体 ❌。日志 `/tmp/v218-baseline-testall.log`（全程约 14 分钟，Vitest 586.82 秒） | 2 失败全是 sim-perf.test.js 墙钟预算项（见 §0.1，两套数字如实记录，预算不放宽） |

基线判定（已实测确认）：mobile-verify **90/93**，未过 3 项全是经营分析
secMonthPL 缺口（`secMonthPL is not defined`，共 4 条 pageerror），与任务要求一致。
机制：`secAnalysis` 内除「单店对比」提前返回外，其余三页签都先调 `secMonthPL()`
（mobile-sections.js:927），未定义即抛，页签不渲染——故单店对比过、三页签败；
城市总览面板进「城市市场」的那条路不走 secAnalysis，故仍过。
CHANGELOG v2.17 原文自述「90/93……4 项未过」存在算术矛盾（93−90=3≠4），
第 4 项（设置页版本）本轮实测已通过，原文亦自述「已改 v2.17 并单点验证通过」，
不应计入该次 90/93 的未过数——见修复 (d)。

### §0.1 sim-perf 墙钟两项失败（test-all.sh 本轮，非 v2.18 回归判定）

- 68 店快进 1 天 ≤150ms：首测中位数 **310.3ms**（五次 308/309/310/311/392），
  重测 **297.7ms**（220/288/298/300/319）→ 失败。
- 200 店快进 1 天 ≤550ms：首测 **882.7ms**（601/869/883/922/928），
  重测 **897.8ms**（827/885/898/901/1385）→ 失败。
- 通过数 1125 + 失败 2 = 1127，与 CHANGELOG v2.17 的 1127 执行数一致，
  除这两项外无其他回归；10 todo 是本轮新建的两个骨架文件（5+5），不计通过/失败。
- 环境说明（不放宽预算）：本轮 74 个 worker 并行跑在共享 VM（1.5 核）上，
  全程 586.82 秒；同轮独立 bench（sim2-stage5 T3-F1）111.6ms 通过，
  stage2 D3-基线亦报 202.6ms「共享 VM 负载下墙钟，仅报告」。
  安静窗口既往基线：v2.16 为 123.42ms（预算内）。是否重跑复核由总协调员定，
  本轮只如实记录，不改预算、不重跑刷数。
- 其余性能项本轮全过：新鲜世界 report-only 503.1ms（只报数）、
  全栈 722.4ms ≤1200ms、发薪 200 连发 8.2ms。

## §1 五项修复验收

### (a) 手机端经营分析三页签有数、零 pageerror（secMonthPL/secPLDisplay 补提后）

- 修复点（系统组，2026-12-12 00:23 已落工作树，未提交）：mobile-sections.js
  补提 **三个**函数 `secMonthPL`/`secPLDisplay`/`secWan`（设计稿初版只写两个，
  实测为三个），与 twin.html:2583/2593/2603 一致；twin.html 同步；原型
  mobile-sections.js 已字节同步（md5 与 twin-repo 一致，见 (e)）。
- 验收：
  - 既有 `tests/e2e/mobile-verify.mjs` 不改，复跑应从基线 90/93 回到 **93/93**，
    零 pageerror、零 console error（其经营分析 4 项断言口径不变）。
  - 新 `tests/e2e/v218-mobile-verify.mjs` A1–A3 试跑结果（2026-12-12，
    日志 `/tmp/v218-trial-mobile3.log`）：**A1 ✅ len=237、A2 ✅ len=148、
    A3 ✅ len=515，全程零 pageerror**；B1–B4/B4b 全绿（见 (b)），总计
    **10/11 通过，1 跳过（B5 人工）**。
  - A2 断言已修正（试跑 1 曾红）：成本中心完整分支为 finMonthPL 写死的
    6 个成本口径（食材成本/人力成本/租金/水电/其他运营/税费 + 成本合计），
    生产源码中不存在「营销推广」行；新鲜开局实测即 6 行完整成本明细
    len=148。旧断言要求「营销推广」行是按想象的渲染写的，属检查写法问题，
    非产品问题；现断言接受三分支（成本行 / partial 空态 / 无账目空态）。
- ✅ 已裁定并落地（2026-12-12，总协调员选 (a)：改断言，不改产品口径；
  (c) 拆「营销推广」行属财务口径改动，不在 v2.18 内）：既有
  `mobile-verify.mjs` 成本中心断言改为「成本中心 && ((食材成本 &&
  人力成本 && 成本合计) || 没有成本明细，列不出成本构成)」，partial 分支
  保留给旧账口径；`v218-mobile-verify.mjs` A2 注释同步。D2 全量重跑
  twin-repo 与原型均为 **93/93**（见 §1(d) D2）。
- 通过标准：两处全绿，且全程 pageerror 为 0（不只三页签无报错）。

### (b) #stCount 计数与实际行数一致（门店表 8 行时显示「共 8 家门店」）

- 根因：`mobile-sections.js:793` / `twin.html:2456` 把 `applyStoreFilter` 当
  `mountTable` 的 onReady 回调，建表瞬间行尚未 active，
  `getDataCount('active')` 为 0，盖掉了 `:778` 先写好的正确值
  「共 `{list.length}` 家门店」。改点在 `secStores` 的 `applyStoreFilter`，
  须同步 twin.html 与两仓库的 mobile-sections.js。
- 验收：新 `tests/e2e/v218-mobile-verify.mjs` B1–B4/B4b **试跑全绿**
  （`/tmp/v218-trial-mobile3.log`）：B1 8 行 → 「共 8 家门店」；
  B2 搜「广州」2 行 → 「共 2 家门店」；B3 清空恢复 8 行 → 「共 8 家门店」；
  **B4（新增，v218-scope §2.5）搜不存在的店名 0 行 → 「共 0 家门店」
  （真实空结果，与 bug 的「8 行却显示 0」正好相反，守卫分支靠本项覆盖）**；
  B4b 清空后恢复 8 行。**B5（新增）新鲜开局进门店管理全程不闪
  「共 0 家门店」——人工 + 截图确认，闪烁窗口 <1 秒，采样断言不可靠，
  本文件不做自动断言，仍为 skip**。
- 落地代码与设计稿 §2.2 的偏差（已实测确认）：实际落地的不是 scope 规定的
  onReady 内 `dataFiltered` 订阅 + `setFilter`，而是独立的 `updateStoreCount`
 （只计数、不 setFilter）——因 `dataFiltered` → `applyStoreFilter` 在测试中
  递归（`Maximum call stack size exceeded`），scope §2.4「重设同一过滤器
  不会递归」的说法在实测中不成立。功能结果一致（B1–B4 全绿），偏差只记不改。
- 单元骨架：`tests/unit/v218-stcount.test.js`（it.todo，事实源归属待定案——
  secStores 不在 sandbox 事实源里，见文件头）。

### (c) mountTable 首挂超时竞态（加载慢时首挂不丢占位或自动重试成功）

- 设计稿已到并已定案（`sandbox/v218-scope.md` §3.2）：**A 超时 5000 → 10000ms；
  B 首挂自动重试否决**（重进页签即重试；重试会闪失败占位）。精确 9999/10000ms
  边界由单元 T9 覆盖（`v216-depttbl.test.js` 已按 §3.3 改为新边界，随 test-all
  跑过 ✅）。落地：`sandbox/hq.js` 与 twin.html 超时均已改为 10000。
- 验收：新 `tests/e2e/v218-verify.mjs` M1/M4/M4b（桌面 twin 8898，路由延迟
  vendor/tabulator.min.js 模拟弱网）与 `tests/unit/v218-mounttable.test.js`
  （it.todo）。M2/M3 为已否决项，记 skip 不填。入口复用 v217-verify.mjs T2
  （进人才管理 → 员工档案，等 #empTbl 15 行）。
- 试跑结果（9 次桌面试跑，2026-12-12，日志 `/tmp/v218-trial-desktop*.log`）：
  V1–V4 ✅、D1 ✅、Z1/Z2 ✅ 始终稳定；**M4b ✅（取消延迟重进后 15 行，
  重进重试语义保留）**；**M1 ❌ 9 次全败、M4 ❌ 8 次未过**——均为环境墙钟
  问题，非产品问题，证据如下（探针日志 `/tmp/v218-m4-probe.log`、
  `/tmp/v218-m4-probe2.log`，探针文件已删）：
  - M1（6 秒延迟首挂成功）：共享 VM 负载下 tabulator 脚本解析约 15~20 秒
    （安静时约 1.6 秒），6 秒延迟 + 解析必顶破 10 秒产品计时器，`_fail`
    先触发、行数恒为 0（试跑实测 rows=0、elapsed 24517~68210ms、
    failPlaceholder=true）。安静窗口试跑曾以 7 秒延迟通过。**M1 定为
    安静窗口专用检查**，负载窗口跑失败时如实记环境数字，不得改小延迟
    （<5 秒即无法区分新旧超时，检查失效）。
  - M4（11 秒延迟出失败占位）：产品行为已由单页探针证实——mount 仅 1 次、
    #empTbl 节点稳定无重渲染、占位「名单暂时打不开」正常出现、`_done`
    正确拦截迟到脚本（placeholder seen=true、rows=0）。双页试跑中占位
    在 35 秒、60 秒观察窗内均未出现（setTimeout 在双页争 CPU 下漂移
    >+25 秒，单页漂移 +9~15 秒）；导航等亦从 60 秒放宽到 120 秒后才不
    再中断（单页探针：栏等约 16 秒、页签等约 26 秒）。
  - M1/M4 的产品计时器权威门是单元 T9（假计时器，test-all 已过），浏览器
    检查只作弱网烟囱；M4 在安静窗口重跑有望变绿，由总协调员定是否重跑。
- 通过标准：M1（安静窗口）+ M4/M4b 全绿；负载窗口的 M1/M4 失败记环境数字，
  不记为产品回归。

### (d) CHANGELOG 数字一致（90/93 对 3 项未过）

- 现状缺口：CHANGELOG v2.17 测试段写「90/93……4 项未过」，93−90=3≠4；
  设置页 1 项原文自述已修复并单点验证通过，不应计入该次未过数。
- **已修复（2026-12-12，并行工作落工作树，未提交）**：措辞改为
  「3 项未过……设置页版本 1 项……已修复，不计入未过」。
  D1 试跑 ✅（解析得实测 90/93、未过 3 项，与文中「3 项未过」相符，
  `/tmp/v218-trial-desktop9.log`）。
- 验收：`tests/e2e/v218-verify.mjs` D1（已填，可跑）：解析 v2.17 段
  mobile-verify 句，断言 `总数−通过数 == 「N 项未过」`。D2（已填，
  2026-12-12 测试组全量重跑）：成本中心断言按总协调员裁定 (a) 改齐后，
  `MOBILE_URL=http://127.0.0.1:8899/mobile.html node tests/e2e/mobile-verify.mjs`
  （twin-repo）**93/93 通过，pageerror 0 条、console error 0 条、无害噪音
  0 条，exit 0**，成本中心项 len=148；日志
  `sandbox/tests/e2e/v218-mobile-verify-twinrepo-full.log`（首轮跑到 67/68
  时 VM 重启中断、浏览器被关，日志另存
  `v218-mobile-verify-twinrepo-interrupted-vmrestart.log`，重启服务后重跑
  全量得上数）。原型 `MOBILE_URL=http://127.0.0.1:8896/mobile.html` 同命令
  **93/93 通过，pageerror 0 条、console error 0 条、无害噪音 0 条，
  exit 0**，成本中心项同为 len=148；日志
  `sandbox/tests/e2e/v218-mobile-verify-prototype-full.log`。CHANGELOG
  v2.18 段数字已按实测改齐（92/93→93/93、0 项未过、原型 93/93），
  与日志逐字相符。
- 通过标准：D1、D2 全绿；v2.18 段数字与实测日志逐字相符。

### (e) 原型 mobile-verify 能跑（若系统组定案为修）

- 文件级根因（已确认，无需浏览器）：
  - P1 红：原型 `mobile.html` 先加载 `sandbox/hq.js`（:941，
    `hq.js:81 const _assetPromises` / `:115 let _tableSeq`），再加载
    `mobile-sections.js`（:986），后者 :412/:446 又声明同名顶层量 →
    SyntaxError，整个 mobile-sections.js 解析失败、手机端全灭。
    （单文件 `node --check` 能过，错只在两文件同页加载时出现；
    twin-repo 侧 v2.15/v2.16 重提时已去重这两行。）
  - P2 绿（已修正认识）：原型 secAnalysis（:686）是 v1.6 旧实现，用写死成本表
    与实时月化估算渲染，全程不调 secMonthPL/secPLDisplay，故 twin-repo
    的 secMonthPL 缺口在原型上不存在；修好 P1 后分析页签能渲染，但数字是
    v1.6 估算口径、不是 finMonthPL 唯一口径（口径差属已知局限）。
- **定案与同步均已完成（2026-12-12）**：系统组定案为字节同步，不手修旧原型
  文件（v218-scope §4.2）。twin-repo 与原型 `mobile-sections.js` md5 已一致
  （`d13bd0209dfe22ad710e89ffc152ca0a`，各含 3 个 `sec*` 定义，0 重复声明）。
  旧根因（原型 hq.js 与 mobile-sections.js 重复声明 `_assetPromises`/
  `_tableSeq` 致解析失败）随同步消除。
- 验收：`tests/e2e/v218-prototype-precheck.mjs`（node-only）**P1 ✅、P2 ✅、
  P3 skip，exit 0**；P3（浏览器全量，`MOBILE_URL=8896 原型 mobile.html` 跑
  mobile-verify.mjs）**已跑（2026-12-12）：93/93 通过，pageerror 0 条、
  console error 0 条，exit 0**（日志
  `sandbox/tests/e2e/v218-mobile-verify-prototype-full.log`）；跨端存档用例
  亦全过，无需按 §4.4 分开计分，原型壳无缺口致运行时失败。
- 通过标准：P1–P3 全绿（P3 按 §4.4 分开计分）；若 P3 出现非解析类大面积
  失败，按 §4.4 回滚同步。

## §2 新增断言放哪里（旧文件改 vs 新文件建）

结论：**新建 `v218-*`，不改旧文件**（与 v216/v217 每版独立 verify 文件的习惯一致）。

| 断言 | 放哪里 | 理由 |
|---|---|---|
| 桌面 v2.18（版本四要素 + mountTable + CHANGELOG） | 新 `tests/e2e/v218-verify.mjs` | 沿 v216/v217-verify.mjs 结构（自起 8898、版本四要素、Z1/Z2）；旧文件是 v2.16/v2.17 的版本快照，改了就丢了当版的验收证据 |
| 手机端 (a)(b) | 新 `tests/e2e/v218-mobile-verify.mjs` | (a) 的验收主体仍是**不改的** `mobile-verify.mjs`（93 项基线可比，v2.18 目标 93/93）；本文件只补 (a) 三页签正向断言 + (b) B1–B3。若把 B1–B3 塞进旧文件，分母 93→96，基线 90/93 不可比，且违反“不改既有测试断言” |
| (c) 单元 | 新 `tests/unit/v218-mounttable.test.js` | mountTable 事实源在 sandbox/hq.js，沿 v216-depttbl.test.js 桩法；it.todo 待设计稿 |
| (b) 单元 | 新 `tests/unit/v218-stcount.test.js` | it.todo；事实源归属待定案（见 §1(b)） |
| (e) 原型前置 | 新 `tests/e2e/v218-prototype-precheck.mjs` | node-only 文件级断言；浏览器全量 P3 待定案 |
| 本清单 | 新 `tests/e2e/v218-ACCEPTANCE.md` | 验收清单与断言落点总表 |

既有文件核查结果：

- `tests/e2e/mobile-verify.mjs`：93 项 check，结构为共享手机端全量套件
  （844×390 真触屏 + 932×430 复核 + 竖屏提示 + 跨端存档双向），
  版本断言只取 `TWIN_GAME_VERSION` 现值（不限死 v2.17），故 v2.18 可直接复跑；
  其中经营分析 4 项断言（损益总览/单店对比/成本中心/城市市场）即 (a) 的验收口径。
- `tests/e2e/v217-verify.mjs`：10 项（页面加载 1 + 版本 V1–V3 3 + 人才 T1–T4 4
  + 零报错 Z1–Z2 2），桌面 1440×900，自起 8898，首尾清 localStorage；
  v218-verify.mjs 复制此骨架，版本字串 v2.17→v2.18，T 段换成 M 段（mountTable），
  另加 D 段（CHANGELOG）与 V4（save.js 头注释版本字串，文件级）。
- `tests/e2e/v216-verify.mjs`：24 项（版本 V1–V3 + 部门表 H1–H3 + 信用 C0–C4
  + 竞品 R0–R2 + Z1–Z2），同款骨架；v218 不动它。

## §3 骨架文件清单（本次新建，均未改生产代码与既有测试）

- `tests/e2e/v218-verify.mjs`——桌面验收，14 项（V1–V4、M1、M2、M3、M4、
  M4b、D1、D2、Z1、Z2）。V1–V4/D1/Z1/Z2 已填可跑且试跑稳定绿；
  M1/M4/M4b 已填（M2/M3 为已否决项，记 skip）；D2 已填（见 §1(d)，全量重跑 twin-repo/原型均 93/93）。
  试跑 9（`/tmp/v218-trial-desktop9.log`）：**9 通过 / 2 失败 / 3 跳过**；
  失败为 M1（安静窗口专用，负载下必败）与 M4（占位观察窗内未见，产品行为
  已由单页探针证实），M4b ✅。文件头已更新为 v2.18 验收口径。
- `tests/e2e/v218-mobile-verify.mjs`——手机验收，11 项（A1–A3、B1–B4/B4b、
  B5、Z1、Z2）。试跑 3（`/tmp/v218-trial-mobile3.log`）：**10/11 通过，
  0 失败，1 跳过（B5 人工）**；A2 断言已按 partial 空态修正。
  在 v2.17 上跑应按预期失败（A 项报 secMonthPL 未定义，B 项 #stCount 为「共 0 家门店」）。
- `tests/e2e/v218-prototype-precheck.mjs`——原型前置检查；**P1 ✅、P2 ✅、
  P3 全量已跑 93/93（见 §1(e)），exit 0**。`node --check` 与实跑均已验证。
- `tests/unit/v218-stcount.test.js`——it.todo ×6（文件现况；test-all 轮次
  报 10 todo 时为 ×5，之后并行工作各加 1 项，以文件现况为准）。
- `tests/unit/v218-mounttable.test.js`——it.todo ×6（同上）。
- `tests/e2e/v218-ACCEPTANCE.md`——本文件。

## §4 待系统组 / 总协调员定的事

1. ~~(c) mountTable 机制~~ ✅ 已定案（v218-scope §3.2：超时 10000ms，否决自动
   重试；T9 边界已改并随 test-all 跑过）。剩余：M1/M4 在安静窗口重跑是否
   安排（负载窗口失败已定性为环境问题，见 §1(c)）。
2. (b) 单元落点：secStores 补提 sandbox 事实源（按 v216 桩法写），
   还是只做浏览器级覆盖（B1–B4）——定案后填 B-U1–B-U6 或关闭本文件。
3. ~~(e) 原型~~ ✅ 已定案并同步完成（字节同步，md5 一致）；P3 全量已跑
   **93/93**（2026-12-12，见 §1(e)），成本中心项 len=148。
4. (d) v2.18 CHANGELOG 措辞：D1 已绿；D2 已填（2026-12-12，见 §1(d)）。
   成本中心断言经总协调员裁定 (a) 改齐（改断言不改产品口径），twin-repo
   与原型全量重跑均 **93/93**，CHANGELOG v2.18 段数字已按实测改齐。
5. B5 人工确认：新鲜开局进门店管理不闪「共 0 家门店」（截图核对），待有人
   在手机端实测后勾选。

## §5 本轮试跑日志总表（2026-12-12，UTC；CST=UTC+8）

| 日志 | 内容 | 结果 |
|---|---|---|
| `/tmp/v218-baseline-mobile-verify.log` | v2.17 基线 mobile-verify（twin-repo） | 90/93，3 项未过（经营分析），4 条 secMonthPL pageerror |
| `/tmp/v218-baseline-testall.log` | v2.17/v2.18 过渡窗口 test-all.sh | Vitest 1125/2/1/10 todo；冒烟 15/15；防漂移 7 段绿 |
| `/tmp/v218-trial-mobile.log` / `mobile2.log` / `mobile3.log` | v218-mobile-verify 试跑 1/2/3 | 试跑 1：9/11（A2 红，断言待修）；试跑 2 被外部 SIGTERM 中断于 A3 后；**试跑 3：10/11，0 失败，B5 跳过** |
| `/tmp/v218-trial-desktop.log` … `desktop9.log` | v218-verify 试跑 1–9 | 试跑 1：9/14（M1/M4 红）；试跑 2：异常中断（等页签 15 秒）；试跑 3：9/14；试跑 4–7：M4 导航 60 秒超时中断；试跑 8：9/14（M4 占位 35 秒窗未见）；**试跑 9：9/14（M4 占位 60 秒窗未见，M4b ✅）** |
| `/tmp/v218-m1-probe.mjs`（已删源文件，日志无留存） | M1 失败探针 | 7 秒延迟安静窗口可过；路由 +2.8 秒命中、行数 +20 秒出现 |
| `/tmp/v218-m4-probe.log` | M4 占位探针（11 秒延迟） | mount 仅 1 次、#empTbl 稳定、占位 +19~25 秒出现、迟到脚本被 _done 拦截 |
| `/tmp/v218-m4-probe2.log` | M4 单页复现探针 | 栏等 ~16 秒、页签等 ~26 秒、占位出现、行数 0——产品行为证实 |
| `/tmp/v218-boot-probe.log` | page4 启动探针 | reload 后栏 11 按钮约 1.2 秒出现（安静窗口） |
| `sandbox/tests/e2e/v218-mobile-verify-twinrepo-interrupted-vmrestart.log` | D2 首轮 twin-repo（8899）全量 | 跑到 67/68 时 VM 重启中断（浏览器被关，零 pageerror/console error），非产品失败 |
| `sandbox/tests/e2e/v218-mobile-verify-twinrepo-full.log` | D2 重跑 twin-repo（8899）全量 | **93/93，pageerror 0、console error 0，exit 0**；成本中心 len=148 |
| `sandbox/tests/e2e/v218-mobile-verify-prototype-full.log` | P3 原型（8896）全量 | **93/93，pageerror 0、console error 0，exit 0**；成本中心 len=148 |

环境备注：本轮中途 8898/8896/8897 三个测试服务曾全部掉线（约 01:05 UTC
发现）；测试组只重启了 8898（`python3 -m http.server 8898`，twin-repo，
200 确认），8896/8897 随后恢复（非本组所起，疑为并行工作的另一 agent
所起）。工作树现况（HEAD `dd6a41c` v2.17，未提交）：M CHANGELOG.md、
mobile-sections.js、mobile.html（另加两行脚本引用 cust2.js/emp3.js，
与 v2.18 五项修复无关，并行工作所加）、sandbox/hq.js、sandbox/save.js、
twin.html；twin.html 已为 v2.18（4 处活版本字串，1 处 v2.17 为历史注释）。
