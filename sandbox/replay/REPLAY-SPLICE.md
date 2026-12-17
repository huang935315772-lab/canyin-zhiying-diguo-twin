# 回看 · 拼接说明（twin v2.1，集成组执行）

> 状态：代码组交付（2026-12-11）。依据 `sandbox/SIMV2-STAGE5-SPEC.md` §1.2/§3
> 与 `sandbox/REPLAY-UI-DRAFT.md`。本文件只写拼入步骤，不写业务逻辑，不改 `twin.html`
> （集成组执行拼版）。

## 1. 本批新增的 sandbox 文件

| 文件 | 内容 | 是否进 build-twin.mjs 清单 |
|---|---|---|
| `sandbox/replay/replay.js`（新） | 回看投影层（只读）：`REPLAY` 对外对象（`dayProjection` / `dayEvents` / `dayDetailEvents` / `chain` / `windows` / `anchorDay`），就绪旗 `REPLAY_READY` | 是——须集成组加一条（见 §2） |
| `sandbox/replay/replay-ui.js`（新） | 回看界面层（只读渲染）：`REPLAYUI` 对外对象（`openDay` / `openEvents` / `dayHTML` / `dayListHTML` / `eventsHTML` / `chainHTML` / 种 → 文案映射表 / 入口接线函数），就绪旗 `REPLAY_UI_READY` | 是——须集成组加一条（见 §2） |

## 2. 集成组执行：拼入顺序与 BLOCKS

拼入顺序：`ledger.js` → `sim.js` → `replay.js` → `replay-ui.js`
（投影读 `SIM2` 与 `SIM.day` 的运行时值，不依赖加载时序；但为防未拼入时
调用方报 `ReferenceError`，仍按此顺序拼）。

`scripts/build-twin.mjs`（twin 仓库内）的 `BLOCKS` 加两条（注意 AGENTS.md
2026-12-10 教训：前一区块的 `end` 标记就是后一区块的 `start` 标记，
加新区块须同步改前一区块的 `end`，不可只插标记；同文件编辑不可并行）：

```js
{ file: 'sandbox/replay/replay.js',
  start: '/* ================= 回看 · 投影层（sandbox/replay/replay.js 拼入，务必与源文件同步改） ================= */',
  end: '/* ================= 回看 · 界面层（sandbox/replay/replay-ui.js 拼入，务必与源文件同步改） ================= */' },
{ file: 'sandbox/replay/replay-ui.js',
  start: '/* ================= 回看 · 界面层（sandbox/replay/replay-ui.js 拼入，务必与源文件同步改） ================= */',
  end: '/* ================= 配送核心系统 · 个体订单（sandbox/delivery.js 拼入，务必与源文件同步改） ================= */' },
```

落点：两区块插在 `sim.js` 区块之后、`delivery.js` 区块之前（`replay.js`
紧跟 `sim.js`，`replay-ui.js` 紧跟 `replay.js`）；按 AGENTS.md 2026-12-10
教训，`sim.js` 区块的 `end` 须同步改为 `replay.js` 的 `start`
（原 `end` 是 delivery 的 `start`，现由 `replay-ui.js` 的 `end` 承接）。
若集成组核对后决定落在其余位置，`end` 必须指向下一区块的 `start`，以核对为准。

拼入时连同两文件顶部的常量块一起带上（AGENTS.md 拼接规矩）：
`replay.js` 的 `REPLAY_DAY_WINDOW` / `REPLAY_EVENT_WINDOW` / `REPLAY_CHAIN_MAX`
与 `replay-ui.js` 的 `REPLAYUI_KIND_TEXT` / `REPLAYUI_KIND_CAT` 映射表——
只拼函数会在运行时报 `ReferenceError`，而页面其他部分仍能加载、错误不易察觉。

## 3. 集成组执行：两处入口接线

入口只读，不新增面板、不新增页签、不冻结时钟（打开回看时底层 live 界面保持原样，
投影是打开那一刻的快照；关闭即回 live 界面，重新读 live 状态重绘）。

1. **主入口——财务中心「现金与日结」页**：日汇总表每行即入口（行 = 一天，
   点行调 `REPLAYUI.openDay(day)` 进该日回看）；表头另放一个按钮，调
   `REPLAYUI.dayListButtonHTML()`（文案「翻看前几天」，打开近 30 天日期列表，
   列表本身由 `REPLAYUI.dayListHTML()` 渲染）。
   若实现时财务页尚无按日行表（以集成组核对为准），退化为单个入口按钮 + 日期列表，
   不许因此阻塞回看开发——日期列表本身就是入口。
2. **次入口（深链）——门店详情页「今天店里的客人」卡**（`cust2StoreFlowHTML`）底部：
   插入 `REPLAYUI.storeLinkHTML(storeId)`（一行小字链接「看看这家店前几天」，
   点开即回看该店、默认最近 7 天）。深链只是预筛参数（`storeId`），不另起一套回看。

弹层：复用现有弹层（从右侧滑出，与门店详情弹层一致）；`openDay` / `openEvents`
返回 HTML 字符串，由调用方塞进弹层。打开后 live 时钟继续推进，投影内容不刷新
（刷新要关了重开，不许边看边变）；关闭不写存档、不清 Tier B、不动总账。

## 4. 冒烟步骤（拼完在浏览器里实际看一次，不只跑 Vitest）

1. 财务中心日汇总表点任意一行：进当日回看，六个数（营收 / 订单 / 流失客人 /
   差评 / 早上账上 / 晚上账上）与当日结算一致，各店表按营收从高到低，当天大事有时间线。
2. 表头「翻看前几天」：近 30 天日期列表，每行「12月3日 · 营收 ¥X · 来了 Y 位客人」；
   点一天进日视图，前一天 / 后一天按钮可翻天。
3. 门店详情卡底部「看看这家店前几天」：进该店回看，顶部店名已锁定，只显示该店的数，
   合计行隐藏。
4. 日视图内切到「一件一件看」（7 天内的日子）：时间线按时间从早到晚，每条一句话，
   点一条展开「因为……」/「之前发生了什么」/「之后怎么样了」；筛「买卖」「人事」
   「对手」「岔子」「总部」各点一次，有事显示、无事显示「这一类今天没有发生什么事。」。
5. 挑 30 天外的日子（或把时钟拨远）：按日浏览仍可用，逐条浏览按钮置灰，
   写「那天的逐条记录已经归档，只剩当天的总数」。
6. 打开回看后等一分钟（时钟继续走）：投影内容不变；关闭后现金、总账、日汇总均不变。

## 5. 不做的事

- 不改 `SIM2.snapshot()` 的轻快照内容（7 个锚点字段）；回看缺的项（某店当日健康分、
  库存水位、某位厨师当时状态）不展示、不编数。
- 不把 Tier B 写进主存档；逐条浏览是本机能力（sidecar 只走本机 `localStorage`），
  界面不许承诺跨设备逐条。
- 不设「回到那一天继续经营」的按钮：回看不改当天的账，不改存档。
