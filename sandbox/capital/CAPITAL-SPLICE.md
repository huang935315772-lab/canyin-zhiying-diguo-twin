# 资本市场中心（一期）· 拼接说明（给协调员）

交付文件：`sandbox/capital/capital.js`（1,450 行）+ 本说明。本轮未改 twin.html、未改任何现有 sandbox 文件（含 `sandbox/bank/bank.js`，与银行的衔接全部走只读接口，见 §4）。依据 `sandbox/CAPITAL-DESIGN.md`，选择题一律用稿中推荐值。

## 结论先行

- capital.js 自包含：顶部 `CAP_PARAMS` + `CAP_POOL`（一期标的池）+ 全部函数必须**整文件拼接**（按 AGENTS.md 规矩，只拼函数会因缺参数区报 ReferenceError）。
- 模块加载即自洽：文件末尾 `capInstall()` 自行完成三件事——懒种子 `GAME.state.capital`、把派生/写操作挂到 `GAME.sel.cap*` / `GAME.mut.capital.*`（store.js 未预置 capital 键，模块自己补，不改 store.js 也能跑）、自订 `GAME.on('time', …)` 日推进（内部按 day 去重、逐日补齐，不改 SIM）。
- 红线自检：本模块从不调用 `borrowOp385 / accrueOp385Interest / money.repay`，不读写 `money.loans`；公司现金进出只走 `GAME.mut.money.spend/earn`（元），资本域内部一律整数分。集团证券仓位护栏 >50% 总资金直接禁止（稿 §8.3）。
- 自检（node+vm 加载 store.js + capital/capital.js，未拼 twin.html）：39 项全过，逐条对应稿 §7.3 不变量见模块交付汇报；界面渲染冒烟（总览/股票/基金/银行与资产管理/期货/一级市场六页签轮渲）零报错。

## 1. 插入锚点

| # | 内容 | 锚点 |
|---|---|---|
| 1 | `sandbox/capital/capital.js` 全文（含顶部 `CAP_PARAMS`、`CAP_POOL`、`CAP_HOLIDAYS_CN`） | 拼入 twin.html 时放在 **store.js 之后**；与 rivals.js / bank/bank.js / credit.js 的相对顺序不限（对手股读 rivals、状态评估读 bank/credit 全部走 typeof 守卫，缺席降级、在场换源）。建议顺序：`store.js → rivals.js → credit.js → bank/bank.js → capital/capital.js → save.js`，且在任何会触发 `GAME` time 事件的代码之前加载完毕（模块在加载末尾才订阅 time 事件） |
| 2 | 构建脚本 | 若走 `scripts/build-twin.mjs` 组装，把 `capital/capital.js` 加入模块清单（位置同上）；mobile 重提脚本同理需包含本文件，否则手机端无资本域 |
| 3 | 测试沙箱 | `tests/unit/harness.js` 的 `LOAD_ORDER` 如需覆盖本模块，由协调员追加 `'capital/capital.js'`（放在 `'store.js'` 之后）；本轮未动 harness |
| 4 | vendor | K 线用现有 ECharts（渲染函数内守卫 `echarts` 存在性，缺席时回落日线表格），不新增依赖 |

## 2. 需协调员改的现有文件清单

### 2.1 save.js —— 恢复行（必需，一段）

- 现状：存档写出是 `GAME.state` 全量克隆，capital 域**自动进档**；写出侧已按稿 §14 在模块内做体积控制（账户/持仓/订单/股权全量；`ledger`/`trades` 各保最近 2000 条 + `ledgerArchive`/`tradesArchive` 年度汇总；日线不进存档、按种子重演，对手股与汇率例外：`bars` 对手股 250 日环形 + `fxHist` 250 日实存在域内，随整仓克隆走）。但 `twinSaveRestorePayload` 只逐域恢复白名单，顶层新键 `capital` 不在名单内——不加恢复行，读档后资本域会回到懒种子（账户与持仓丢失）。
- 改法：在 save.js ②b 配送域恢复块之后（现 `if (g && g.delivery) { … }` 块后，与 bank/valuation 的恢复行同处依次排列）加：

```js
  /* ②d 资本市场域：game 克隆整体恢复（双账户/持仓/订单/流水/股权结构）；
   * 恢复后 capRestore() 清行情运行时缓存并按 T+1 口径重对齐可卖股数。
   * 旧档没有 capital 时保持懒种子值，不凭空造账户流水。 */
  if (g && g.capital) {
    try { GAME.state.capital = _saveClone(g.capital); if (typeof capRestore === 'function') capRestore(); } catch (e) {}
  }
```

- `TWIN_SAVE_FORMAT` 保持 1 不变；旧档无 `g.capital` 时不加任何动作，首次进入资本市场时懒种子（开局状态按当时游戏日初始化，历史 K 线从种子重演补齐）。

### 2.2 store.js —— 占位（可选，不改也能跑）

- 可选：在 `state` 字面量里加一行 `capital: null,`（与 `delivery: null` 同款注释），仅为可读性；capital.js 对 `GAME.state.capital` 缺失/null 都能懒种子，不加不影响运行与存档写出。

### 2.3 左栏入口「资本市场」（必需，twin.html 导航一处）

- 稿 §15.1：左侧导航在「城市发展」与「系统设置」之间新增一项 **「资本市场」**（与配送同级），**不新增总部部门**（不补 DEPT_POS/DEPT_SKILLS 等常量）。
- 挂接：导航项点击后调用本模块渲染函数 `capCapitalHome(el, B)`（第二、三参可缺省）；页内自带顶部集团/个人账户切换与六个模块页签 + 市场总览，协调员只需给一个内容容器。
- 财务管理中心归口（稿 §15.1）：`hq.js` 中 `id:'fin'` 部门的 `mods` 数组可追加一项 `{ t: '资本市场', sp: 'capital' }` 作为待办入口跳转导航页（不另建部门账）；`renderMod` 里加一支跳导航即可，本模块不依赖此项运行，协调员可后置。

### 2.4 审批执行钩子（必需，appr.js 的 execAppr 一处）

- 稿 §12.2：分红、注资、集团大额投资走「批准 ≠ 执行」两段。本模块发起侧已接好：`capRequestChannel(kind, amountC, note)` 在 appr 体系在场时调 `newAppr('重大投资', '财务管理中心', …)` 发起（标题注明资本事项），并把返回的审批单 id 记进 `pendingChannels[].apprId`、同时在审批单上标 `a.capitalChannelId`；appr 缺席时只记 pendingChannels。
- 需协调员在 `execAppr(id)` 的既有分支区加一支（放在其他 `a.xxx` 分支旁）：审批执行时若带 `capitalChannelId`，把对应 pending 记录置 `已批准` 并调执行函数；执行失败（如届时现金不足）须回滚为「已批准 · 执行失败」留痕，不许静默吞掉（稿 §12.2）：

```js
  if (a.capitalChannelId && typeof capState === 'function' && typeof capTransfer === 'function') {
    var cst = capState(); var crec = null;
    (cst.pendingChannels || []).forEach(function (r) { if (r.id === a.capitalChannelId) crec = r; });
    if (crec && crec.status !== '已执行') {
      crec.status = '已批准';
      var cr = capTransfer(crec.kind, crec.amountC, { channelId: crec.id, approved: true, profitC: (typeof a.capitalProfitC === 'number') ? a.capitalProfitC : undefined });
      if (!cr.ok) { crec.status = '已批准 · 执行失败'; crec.failReason = cr.reason || ''; }
    }
  }
```

- 注意：`execAppr` 现有逻辑会对 `money:true` 的审批先 `GAME.mut.money.spend(a.amount)`——资本事项的钱由 `capTransfer` 自己走 money 通道，**不要双扣**：协调员给资本事项审批单打标时请让其走上面这支且跳过通用 spend（建议在 `newAppr` 返回后由发起方置 `a.money = false` 并在 execAppr 通用 spend 前加 `if (a.capitalChannelId) { /* 走资本支 */ }` 的分流判断；具体写法以拼接时 appr.js 实际结构为准，原则只有一条：资本事项的公司现金只动一次、且只在 capTransfer 内动）。

### 2.5 创始人薪酬发薪链挂接（必需，SIM 发薪链一处）

- 稿 §3.2 通道二：创始人月薪 ¥6 万随公司发薪链同日发放，年度预算一次立规、年内不逐月审批，个税由本模块代扣，金额计入公司人工成本。
- 本模块提供月度入账函数 `capPayFounderSalary(opts)`（即 `GAME.mut.capital.payFounderSalary()`），内部按游戏年月去重（同月重复调用直接拒绝），发薪失败（公司现金不足）返回 `{ok:false}` 不动账。
- 需协调员在 SIM 月度发薪处理（发薪日结算处）末尾加一行守卫调用：

```js
  if (typeof capPayFounderSalary === 'function') { try { capPayFounderSalary({}); } catch (e) {} }
```

- 人工成本口径：薪酬总额（¥6 万/月，含代扣个税部分）即公司人工成本，流水已在 capital 域记 `company/薪酬` 一笔备忘；财务报表若要并入月度人工成本汇总，读 `GAME.state.capital.ledger` 中 `acct==='company' && kind==='薪酬'` 的条目求和，不要在 SIM 侧另记一份（防双算）。

## 3. 与 bank 模块的衔接（只读，不改对方文件）

- 「银行与资产管理」页签是聚合视图（稿 §12.1）：存款总额读 `GAME.sel.bankTotalDeposits()`、贷款余额读 `GAME.sel.bankLoanBalance()`（均 typeof 守卫，bank 缺席时回落到汇总文案），本模块一行不写 bank 域、不调 bank 的写函数。
- 反向输入只有一条：市场状态评估读 `GAME.state.bank.bankState` 的额度松紧作危机复合压力的一项（守卫读取，稿 §8.1）；LPR 在一期不直接参与 A股定价，无写回。
- 现金管理建议只给对照表（活期/定期/红利ETF/沪深300ETF），建议不执行，办理回财务中心银行模块（界面已注明）。

## 4. 口径说明（协调员联调时核对）

- **日推进口径**：稿 §2.1 写「挂 SIM 日界」，按共享契约译为本模块自订 `GAME.on('time')` + day 去重逐日补齐（与 bank/credit 同款），不改 SIM；顺序上在本模块订阅注册时点之后于 SIM 日界处理执行，生成日线时读的是已发布的财报与 rivals 状态。
- **划转取整**（稿 §2.3）：公司现金（元）↔ 资本域（分）的三条跨界与内部调拨一律以元为最小单位（划出 X 元 → 证券账户 +X×100 分；划回只认整元，零头分留证券账户）；个人银行↔个人证券精确到分。
- **可分配利润**：分红执行的 `profitC` 由财务侧在审批执行时给出（见 §2.4 的 `a.capitalProfitC`），或 opts 直传；未给且 SIM 在场时按 `SIM.lastSettle.profit × 12` 守卫估算，再缺则拒绝分红（不开后门）。
- **注资稀释**：按注册资本口径重算（稿 §3.2 的「投前估值」在一期以注册资本账面值承接，估值引擎的正式投前估值属四期/估值模块口径，届时只改 `capTransfer('inject')` 一处）。
- **对手股财报**：守卫读 `GAME.state.rivals.brands`（id/quality/priceIdx/storesGZ）；rivals 缺席时降级为模块自有参数，财报条目 `source` 字段记「自有参数」以便联调核对（该字段不进界面文案）。
- **真实行情面板**：参数 `CAP_PARAMS.showRealPanel = false`，一期不做、不留假装启用的开关（稿 §13.1/§17 拍板 1 推荐）。

## 5. 冒烟方法（拼好后在浏览器控制台）

```js
CAP_READY                       // true
var st = capState();            // 看：accounts.founder.bankC=150000000、equityStruct 78/12/10、inst 共 31 个标的
capTransfer('dividend', 10000000, { approved: true, profitC: 30000000 })  // {ok:true}，GAME_CASH -100000，个人银行 +6240000（78% 扣 20% 税）
capPayFounderSalary({})         // {ok:true}，GAME_CASH -60000；同月再调 {ok:false}
capTransfer('inject', 5000000, {})   // 个人 -5000000 分，公司 +50000 元，founderPct>78 且 history 有「注资」
capTransfer('internal', 5000000, { dir: 'in' })  // {ok:false}：此时现金 ¥155,700，划后仓位 32.1% 超三成、未批必拒（调拨审批「仓位>30% 或 金额>¥50万」任一满足即需审批，稿 §3.2/§8.3，2026-12-04 定案）
capTransfer('internal', 5000000, { dir: 'in', approved: true })  // {ok:true}，集团证券 availC=5000000
capBankSecTransfer('in', 20000000); capPlaceOrder('founder', '601101.SH', 'buy', 1000, { type: 'market' }); capProcessOrders()
st.trades                       // 1 笔，fees 分项（commissionC/stampC=0/transferC）；重复 capSettleTrade(tid) 状态不变
GAME.mut.time.advanceDays(1)    // T+1 解冻：pos['601101.SH'].availQty=1000；卖出后所得进 unsettledC，交收日后挪入 availC
capCapitalHome(document.querySelector('#内容容器'))  // 总览/股票/基金/银行与资产管理可切换操作，K 线出图
```

预期零 pageerror；界面检查按 game_ui_copy_audit 逐条看（本模块玩家可见文案已自查：行情区固定标注「模拟行情」，分钟线标注「盘中走势由当日行情推演」，未开放页签写市场现状、无占位式说法，副标题无功能清单）。

## 6. 本轮未做（稿 §16 二/三/四期）

- 二期：港股 + 美股（独立日历/汇率折算/各自费用与交收，`fx` 与汇率快照字段已预留）、场外基金（未知价/净值/赎回周期）、财报与公告系统完整版、恒生/标普指数页。
- 三期：期货（保证金/每日无负债/追保强平，账户字段 `fut: null` 已预留）、期权、融资融券（不变量 11 待三期落测）、风险揭示与权限开通流程。
- 四期：IPO 全流程（项目+审核+发行，`ipo: null` 已预留）、上市后持续义务、定向增发/配股/可转债/公司债、并购重组、集团资本运作完整面（对外股权投资 `corp.equity`、子公司股权 `corp.subs` 一期只记账不交易）。
- 一期内的已知简化：退市只做判定、停牌与公告（整理期撮合与清算价值结算未做）；市价大单部分成交余量按 tif 记账但未转限价单挂单；股息税持股期按持仓最早批次近似（FIFO 批次已落 `pos.lotsBuy`，精确逐批补扣待二期财报系统完整版时补）。
