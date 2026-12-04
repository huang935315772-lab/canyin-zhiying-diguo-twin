# 银行与金融体系（一期）· 拼接说明（给协调员）

交付文件：`sandbox/bank/bank.js`（1,094 行，本说明不含代码改动）。本轮未改 twin.html 与任何现有 sandbox 文件；以下均为需要协调员动手/拍板的事项。

## 结论先行

- bank.js 是自包含模块：顶部 `BANK_PARAMS` 常量区 + 全部函数必须**整文件拼接**（按 AGENTS.md 规矩，只拼函数会因缺 `BANK_PARAMS` 报 ReferenceError）。
- 模块加载即自洽：文件末尾 `bankInstall()` 自行完成三件事——懒种子 `GAME.state.bank`、把派生/写操作挂到 `GAME.sel.bank*` / `GAME.mut.bank.*`（store.js 未预置 bank 键，模块自己补，不需要改 store.js 才能跑）、自订 `GAME.on('time', …)` 日推进。**不需要改 SIM，不需要改 store.js 才能运行**；仍需协调员改的只有存档恢复一行与财务中心入口（见 §2）。
- 红线自检：bank.js 从不调用 `borrowOp385 / accrueOp385Interest / money.repay`（仅注释提及），不读写 `money.loans`；op385 与 ¥180 万旧贷一行未碰。新银行贷款放款走 `GAME.mut.money.borrow`（债务+现金同额、只动一次，金额按万元口径，UI 输入步长已设 10000）。

## 1. 插入锚点

| # | 内容 | 锚点 |
|---|---|---|
| 1 | `sandbox/bank/bank.js` 全文（含顶部 `BANK_PARAMS`） | 拼入 twin.html 时放在 **store.js 之后**；与 credit.js 的相对顺序不限（bank 对 credit 全部走 typeof 守卫，缺席降级、在场换源，两种顺序都已自检）。建议顺序：`store.js → credit.js → bank.js → save.js`，且在任何会触发 `GAME` time 事件的代码之前加载完毕（模块在加载末尾才订阅 time 事件） |
| 2 | 构建脚本 | 若走 `scripts/build-twin.mjs` 组装，把 `bank.js` 加入模块清单（位置同上）；mobile 重提脚本同理需包含本文件，否则手机端无银行域 |
| 3 | 测试沙箱 | `tests/unit/harness.js` 的 `LOAD_ORDER` 如需覆盖银行模块，由协调员追加 `'bank.js'`（放在 `'store.js'` 之后即可）；本轮未动 harness |

## 2. 需协调员改的现有文件清单

### 2.1 save.js —— 恢复行（必需，一行）

- 现状：存档写出是 `GAME.state` 全量克隆（save.js `game = JSON.parse(JSON.stringify(GAME.state))`），bank 域**自动进档**，无需改写出侧。但 `twinSaveRestorePayload` 只逐域恢复白名单（time/money/stores/inventory/delivery/企业域），顶层新键 `bank` 不在恢复名单内——不加恢复行，读档后 bank 域会回到懒种子（存款/贷款丢失）。
- 改法：在 save.js ②b 配送域恢复块之后（现 `if (g && g.delivery) { … }` 块后）加同款一行：

```js
if (g && g.bank) { try { GAME.state.bank = _saveClone(g.bank); } catch (e) {} }
```

- 旧档无 `g.bank` 时不加任何动作：bank.js 懒种子按 BANK 稿 §11 补齐（LPR 开局值 3.00%/3.50%、基本户工商银行、信用 72 分、无存款无银行贷款），`TWIN_SAVE_FORMAT` 保持 1 不变。
- 恢复后无需调专用 restore 函数：`bankStateData()` 会逐字段补齐缺省，`_lastDailyDay` 随档恢复、日推进不会重跑历史天数。

### 2.2 store.js —— 占位（可选，不改也能跑）

- 可选：在 `state` 字面量里加一行 `bank: null,`（与 `delivery: null` 同款注释），仅为可读性；bank.js 对 `GAME.state.bank` 缺失/null 都能懒种子，不加不影响运行与存档写出。

### 2.3 财务中心入口挂接（必需，hq.js 两处）

银行关系归财务管理中心（BANK 稿 §8.1），不新增部门。挂接方式与现有 `sp` 模块同构：

1. `hq.js` 中 `id:'fin'` 部门的 `mods` 数组追加一项：`{ t: '银行与融资', sp: 'bankfin' }`。
2. `hq.js` 的 `renderMod(el, d, mod)` 里在 `finreport` 分支旁加一支：

```js
if (mod.sp === 'bankfin') { if (typeof bankFinanceHome === 'function') { bankFinanceHome(el, B, d); } else { el.innerHTML = '<h4>银行与融资</h4><div style="font-size:12px;color:var(--mut);font-weight:700">暂未加载。</div>'; } return; }
```

（`B` 为 renderMod 所在作用域的工作台容器变量名，以协调员拼接时实际变量名为准；`bankFinanceHome(el, B, dept)` 第三参可缺省。）
3. 可选 KPI（BANK 稿 §8.1）：财务中心 KPI 与「三大报表与资金」的「银行贷款」行改读 `GAME.sel.bankLoanBalance()` / `GAME.state.money.loan` 与 `bankKpis()`——本轮 bank.js 已提供 `bankKpis()` 与 sel 读数，改不改、何时改由协调员定，bank.js 不依赖它。

### 2.4 扩张管线贷款入口（仅建议，本轮不动）

- BANK 稿 §8.3：一期扩张资金缺口**保持 op385 路径原样不动**（本模块已遵守，未碰 expand.js）。
- 二期可选并轨建议：扩张财务关卡现金不足处，在现有 op385 即时到账按钮旁增加第二个选项「银行贷款（今日报价 X%，约等 N 天）」，数据现成可读：报价 `bankLoanQuote(bankId,'op')`、可借额度 `GAME.sel.bankCreditLineLeft(bankId)`、审批天数 `bankById(bankId).approveDays`。是否并轨是 BANK 稿 §13 拍板 2，**未拍板前不要改扩张管线**。

### 2.5 与 credit 模块的对接确认（无代码改动，联调时核对）

- bank.js 按 CREDIT 稿 §13 消费三个名字（全部 typeof 守卫）：读 `GAME.sel.creditBankFeed()`（取 `.repay` / `.tax` / `.inquiries30d`）、读 `GAME.sel.creditTaxGrade()`、写 `GAME.mut.credit.noteInquiry(bankId, '贷款审批', true)`（在 `bankApplyLoan` 审批前调用一次）。
- feed 字段做了宽容读取（`repay.rolls|rollCount|capitalized`、`overdueCount|overdues`、`closedCount|settled`、`tax.overdueCount|overduePeriods`、`inquiries30d` 可为数字/数组/`{count}`）；联调时请以 credit 工人的最终字段名为准复核一遍，若字段名不同，只需改 bank.js 中 `bankCreditFactors` / `_bankInquiries30d` 两处读取。
- CREDIT 稿 §13 约定废弃 `bank.credit.events` 作为底账：bank.js 仍保留该字段仅作本模块信用分的展示流水（上限 100 条），事实底账以 credit.ledger 为准，不冲突；若协调员要求彻底废弃，删 bank.js 中两处 `st.credit.events.push` 即可，不影响计分（计分读 feed/台账，不读 events）。

## 3. 口径差异说明（契约第 4 条）

- 稿中 §8.4 写「SIM 日界五步」，实现翻译为 **bank.js 自订 `GAME.on('time')`**：内部 `_lastDailyDay` 去重，时钟跨多日时逐日补跑（单次上限 370 天）。计息发生在日界事件里，每笔合同按自己的 `lastInterestDay` 计算跨度，**同一天的利息只动一次**（自检已验：同日重复调 `bankAccrueLoanInterest` 第二次金额为 0 变化）。
- 与 SIM 现有 op385 计息的先后：本模块订阅注册晚于 SIM 的日界处理时，顺序为 op385 先、银行后（与稿 §8.4 一致）；两者读各自合同的 rate，互不影响。
- 负债率闸门（稿 §4.4 的 65%）：游戏没有资产负债表（见 VALUATION 稿审查），一期分母用代理值 `现金+存款 + 门店数 × BANK_PARAMS.storeAssetBookYuan（¥25 万/店）`，集中在参数区、注释已标明非估值口径；协调员/用户若有正式口径，改参数区一处即可。

## 4. 冒烟方法（拼好后在浏览器控制台）

```js
bankReport()                 // 看：day、lpr{y1:0.03,y5:0.035}、credit.score=72、rows 15 家、totalLoan=1800000
bankQuoteOf('gzrcb')         // 看：depTerm1y 应为全场较高一档；loanOp 为数字；dir 各字段为整数 bp
bankPlaceDeposit('term','gzrcb',50000,365)   // {ok:true}，GAME_CASH 减 50000，bankTotalDeposits()===50000
var a = bankApplyLoan('gzcb','op',200000,'fixed',365,{}); a.ok   // true，a.approveDays≥1
GAME.mut.time.advanceDays(a.approveDays + 1) // 或正常推进游戏天数；之后：
GAME.state.bank.bankLoans    // 应有 1 笔 status:'active'，GAME_LOAN 较申请前 +200000
bankRepayLoan(GAME.state.bank.bankLoans[0].id, 0)  // {ok:true, closed:true}，GAME_LOAN 回落
bankFinanceHome(document.querySelector('#modBody')) // 或从财务中心点「银行与融资」：行情表 15 行、基本户卡、存款/贷款/信用页签可切换操作
```

预期零 pageerror；界面检查按 game_ui_copy_audit 逐条看（本模块玩家可见文案已自查：无「加点/spread/模型/状态机」等词，副标题无功能清单）。

## 5. 本轮未做（后期，稿 §12 二/三期）

LPR 季度宏观评估与预告生成（二期，`lpr.signal` 字段已预留、界面已留预告位）、信用完整版（逾期全行收紧、流贷用途核查）、工资代发联动、供应链金融（代付/早付折扣，仅留 `bankAskBankPay/bankPaySupplierEarly` 守卫 stub）、收单结算（`bankSignAcquire` stub）、低风险理财售卖（行情已报价 `wealth` 字段，`placeDeposit` 拒绝 wealth 类型）、审批系统两段等待（稿 §8.2 的 appr 链，一期只做银行审批天数一段）、抵押物登记防重复抵押（三期）。
