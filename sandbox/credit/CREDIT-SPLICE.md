# 企业信用 · 拼接说明（给协调员）

## 结论先行

- **本轮没有改 twin.html，也没有改任何现有 sandbox 文件**（只新增 `credit.js` 与本说明）。
- 拼接 = 把 `sandbox/credit/credit.js` **全文**（含顶部 `CREDIT_PARAMS` 参数区与梯度/等级常量表，
  只拼函数会报 ReferenceError）拼进 twin.html，再按下文改 3 个现有文件各一处。
- 拼完必做冒烟（见文末），成套测试按项目节奏统一做（本轮未跑）。

## 1. twin.html 插入锚点

把 `credit.js` 全文插在**存档系统 banner 之前**，即下面这行 banner 的正上方：

```
/* ================= twin 本地存档 v1.0：twinsave.js 快照/恢复 + save.js 存档系统 ================= */
```

理由：credit.js 只依赖 store.js 的 `GAME`（在其之前已拼入）与可选的 `SIM`
（全部 typeof 守卫，加载顺序不敏感）；放在存档系统附近便于与第 2 条的恢复行对照。
文件自带就绪旗 `CREDIT_READY` 与 `GAME.on('time')` 日界订阅，拼入即生效，不需要额外接线代码。

## 2. 需协调员改的现有文件清单

### 2.1 store.js（占位，可选但建议）

在 `GAME.state` 里 `delivery: null,` 一行之后加一行占位（与 delivery 同款注释风格）：

```js
    /* 企业信用域：sandbox/credit/credit.js 懒种子（ledger/loanNotes/taxGrade/public/
     * inquiries/repairs/tier）；存档整体克隆 GAME.state 时自动进 twin_save_v1，恢复见 save.js ②c。 */
    credit: null,
```

不加也能跑（credit.js 懒种子会直接给 `GAME.state.credit` 赋值，序列化照样带上），
加了更符合现有域的占位惯例。`GAME.sel.credit*` / `GAME.mut.credit.*` 由 credit.js
加载时自注册（`creditInstall()`），**store.js 的 sel/mut 不要再加同名定义**。

### 2.2 save.js（恢复行，必须）

在 `twinSaveRestorePayload` 的 **②b 配送域恢复块之后**加 ②c（与 ②b 同款守卫）：

```js
  /* ②c 企业信用域：game 克隆整体恢复（事实流水 / 纳税等级 / 公共记录）；
   * 恢复后由 creditRestore() 对齐巡查基线并给 7 天读档宽限。
   * 旧档没有 credit 时保持懒种子值，首次访问按 §10.3 追溯种子，不编造历史。 */
  if (g && g.credit) {
    try { GAME.state.credit = _saveClone(g.credit); if (typeof creditRestore === 'function') creditRestore(); } catch (e) {}
  }
```

- 域名：`credit`；恢复函数名：`creditRestore`。
- 保存侧不用改：`twinSaveBuildPayload` 是 GAME.state 全量克隆，credit 域自动进档，
  `TWIN_SAVE_FORMAT` 保持 1 不变。

### 2.3 hq.js（财务中心入口，必须，两处）

财务管理中心（`id:'fin'`）的 `mods` 数组末尾加一项（与银行模块「银行与融资」并列预留，
本模块只加自己这项）：

```js
{ t: '企业信用', sp: 'credit' }
```

`renderMod(el, d, mod)` 里在 `finreport` 分支之后（或任一 sp 分支同级处）加一支：

```js
  if (mod.sp === 'credit') {
    if (typeof creditCenterHome === 'function') { creditCenterHome(el, d, mod); return; }
    el.innerHTML = '<h4>企业信用</h4><div style="font-size:12px;color:var(--mut);font-weight:700">信用账本还没就绪，稍后再看。</div>';
    return;
  }
```

- 渲染函数：`creditCenterHome(el, B, d)`（内部含五个子页：信用报告 / 纳税信用 /
  公共记录 / 信用日历 / 修复事项，子页状态在模块内 `creditTab`）。
- 挂接体系：总部管理 → 财务管理中心工作台 → 模块页签（`deptWorkbench` → `renderMod`），
  不新增部门、不新增页签体系。
- 可选：财务中心页眉指标可用 `creditKpis()`（返回四项 [标签, 值]）。

> 注意：twin.html 里有 store.js / save.js / hq.js 的拼入副本，上述三处改动要同步进
> twin.html 的对应副本（或走 `scripts/build-twin.mjs` 重拼），只改 sandbox 源文件不生效。

## 3. 银行模块的接口（§13，名字一字不差，银行工人按此消费）

| 函数 | 签名 | 说明 |
|---|---|---|
| `GAME.sel.creditBankFeed()` | → `{ repay:{rollovers, overdueCount, maxOverdueDays, clearedCount, openOverdue, openOverdueDays}, tax:{grade, overduePeriods365, arrearsOpen, arrearsAmount, paid365}, inquiries30d, tier, publicActive }` | 银行分「还款记录」「纳税记录」两因子换源到这里 |
| `GAME.sel.creditTaxGrade()` | → `'A'|'B'|'M'|'C'|'D'` | 银税互动 / 信用贷额度系数读这一处 |
| `GAME.sel.creditTier()` | → 0–3 | 失信梯度缓存（日界重算） |
| `GAME.sel.creditInvoiceCap()` | → D 级 0.5，其余 1 | D 级发票制度上限读数（一期只供读，不回压 SIM.calcTax；接线时在税务账单生成处取小即可） |
| `GAME.mut.credit.noteInquiry(by, reason, hard)` | 全局同名函数 `creditNoteInquiry(by, reason, hard)` | 银行 `applyLoan` 审批前调 `creditNoteInquiry(bankId, '贷款审批', true)` 记硬查询 |
| `GAME.mut.credit.record(cat, kind, ref, opts)` | opts: `{day?, amount?, days?, level?, note?}` | 各系统落账唯一入口，只许追加 |
| `GAME.sel.creditPayFacts(days)` | → 供应商付款画像 | 一期结构到位、暂无数据（二期供应商落账后有数） |
| `GAME.sel.creditReport()` / `creditLoanView(ref)` / `creditPublicActive()` / `creditCalendar(a,b)` | 见 credit.js | 报告与日历现算 |

银行贷款逾期判定归本模块：银行域上线后，本模块日界巡查 `GAME.state.bank.bankLoans`
（元素需有 `id / takenDay / dueDay / balance|principal / status`），到期次日起按
1–30 / 31–90 / 90+ 分档落账，结清记「逾期结清」；罚息与扣分仍归银行侧。

## 4. 冒烟方法（拼完后在浏览器控制台）

```js
creditState()                       // 返回 credit 域：taxGrade.grade 应为 'B'，loanNotes 含 old180
GAME.sel.creditReport()             // 五部分：basic.taxGrade 'B'、openLoans 含 ¥180 万存量账户、badCurrent 空
GAME.mut.money.borrowOp385(100000)  // 借一笔经营贷
GAME.mut.time.advanceDays(1)        // 过一天：控制台应能看到流水多一笔「借款发生」
GAME.sel.creditBankFeed()           // repay.clearedCount 等字段有结构、inquiries30d 为 0
GAME.mut.credit.noteInquiry('icbc','贷款审批',true); GAME.sel.creditBankFeed().inquiries30d  // 应为 1
```

界面冒烟：总部管理 → 财务管理中心 → 「企业信用」页签，五个子页逐个点开，
信用报告能看到存量贷款与 B 级、无报错；纳税信用页有评级历史首条「存量推定」。

## 5. 已知边界（拼时勿误判为 bug）

- 开局第 214–243 天是保护期：负面事实照记，但等级显示为「提示」、不进失信梯度
  （设计稿 §13）；纳税等级的即时降级不受保护期影响（§4.2）。
- op385 没有到期日，它的「不良」信号只有利息滚本一笔（§3.2）；利息按时扣付
  不落账（SIM 的计息函数不回传逐笔结果，一期不为此改 store.js / sim.js）。
- 公共记录一期不自动生成（食安/税务/用工处罚的生成规则在二期）；`creditAddPublic`
  与修复线已就位，税务处罚有一条例外通道：欠税账单逾期 >15 天仍未缴时，
  日界巡查会落一笔税务处罚公共记录 + 纳税事实（§5.1），这是纳税等级直降 D 的事实来源。
- 报告「基本信息」里的基本户行一期为 null（银行系统开户后才有），界面不显示假行号。
