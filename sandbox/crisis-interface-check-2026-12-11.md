# 危机二期接口核对结果（只读核对，2026-12-11）

来源：原 `sandbox/citystats-sz-cd-draft.js` 末尾附录，城市数据并入 citystats.js 后
草稿文件已删，本节原样移出保留，供危机二期组参考。内容未改动。

```
/* ---- 危机二期接口核对结果（只读核对，2026-12-11） ----
 * 1) 信用落账口：有。GAME.mut.credit.record(cat, kind, ref, opts)，
 *    实现为 credit/credit.js:209 function creditRecord(cat, kind, ref, opts)，
 *    由 creditInstall()（credit.js:799–827）注册到 GAME.mut.credit；
 *    opts: { day?, amount?, days?, level?（良好/提示/不良/严重）, note? }；
 *    返回记账条目 e（{ id:'CR'+seq, day, cat, kind, ref, level, note, amount?, days? }）。
 *    注意：cat==='纳税' 且 kind 为「欠税发生/税务处罚」时会触发纳税等级即时降档；
 *    危机落账建议用 cat='公共'（credit.js:365 有先例：creditRecord('公共', kind, ...)）。
 *    另有 GAME.sel.crisisActive（crisis.js:1138 挂载，crisis.js:818 定义）：
 *    crisisActive() 返回 state==='进行中' 的危机事件数组。
 * 2) 资本股价一次性冲击口：无此口（无公开封装函数）。
 *    只有内部机制：capital/capital.js:396 财报暴雷时内部赋值
 *    inst.finShock = { day: capNextTradingDay(day), ret: -(0.08 + …) }，
 *    capDailyReturn（:445–447）当 inst.finShock.day === day 时把 ret 计入当日收益；
 *    幅度表 CAP_PARAMS.shockBands（:66）finBad [-0.15,-0.08] 等仅为幅度表。
 *    危机二期如需股价冲击，须新增写口（或直接给目标 inst 写 finShock，但无封装函数，
 *    且须注意日线是（种子，标的，交易日，财报序列）纯函数重演，见 capital.js:404 注释）。
 *    另：市场层「危机」状态（regime.state）由 20 日回撤自动判定（:1133–1141），
 *    不是外部可写的开关。
 * 3) 估值报告「风险提示」段落：无此段落。finance/valuation-report.js 的
 *    valReportHTML 段落为：KPI、DCF、 可比公司、敏感性矩阵、调整事项、
 *    「核心假设」「完整性检查」「估值局限」——有「估值局限」而无「风险提示」。
 *    银行动态报价是否读危机状态：不读。bank/bank.js 全文无 "crisis" 字样；
 *    报价入口 _bankRawQuote(st, prof, day, credit)（:463）与 bankRefreshQuotes(day, force)
 *    （:496）、bankQuotes()（:530），输入只有宏观 LPR、银行自身状态（spreadAdj/
 *    quota/hunger）与信用评分（bankCreditTier / bankCreditFeed），不读
 *    GAME.sel.crisisActive。危机二期如需银行收紧联动，须新增。
 */
```
