/* v2.18 mountTable 首挂超时竞态单元骨架（修复 c）。
 * 定案已到（v218-scope §3.2）：选 A——超时 5000ms → 10000ms（sandbox/hq.js:117
 *   函数内 var，只改值）；否决 B——首挂失败自动重试（收益为零的等待、状态机
 *   变复杂、根因不在没重试）。故 M-U2/M-U3（自动重试）不再填，已否决。
 * 事实源：sandbox/hq.js:116-139（mountTable，_LOAD_TIMEOUT_MS = 10000；
 *   _fail 写占位「名单暂时打不开，稍后再进来看」并调 onFail(el, seq)；
 *   成功分支 `new Tabulator(el, config)` 后调 onReady）。
 * 已知竞态（v2.16 既有，CHANGELOG v2.17 已知问题）：Tabulator 懒加载约
 *   2.8–5.4 秒，与 5 秒超时贴身竞跑，超时先到则表建不出来，重进页签即恢复。
 * 桩法复用 tests/unit/v216-depttbl.test.js（MiniEl / TabStub / fakeTimers /
 *   可控 deferred ensureTabulator）；v217-verify.mjs T2 是浏览器侧同款验证入口
 *   （进人才管理 → 员工档案，等 #empTbl 15 行；首挂未成时重进即重试）。
 * 边界断言已由 v216-depttbl.test.js T9 覆盖（9999ms 仍加载占位、10000ms 变
 *   失败占位；T5/T5b/T7 同步改走 10000ms），本文件不再重复填断言。
 * 跑法：cd sandbox && npx vitest run tests/unit/v218-mounttable.test.js
 *   （it.todo 只报待办，不红不绿。）
 */
import { describe, it } from 'vitest';

describe('v2.18 mountTable 首挂超时竞态（修复 c）', () => {
  it.todo('M-U1 加载慢时首挂不丢占位：#deptTbl / #empTbl 首挂即见加载占位，超时前不被失败占位覆盖（已由 v216-depttbl T5 覆盖，走 10000ms）');
  it.todo('M-U2（已否决，不填）：首挂超时后自动重试——v218-scope §3.2 否决，重进页签即重试');
  it.todo('M-U3（已否决，不填）：重试成功后 onReady 调用次数——无重试机制，此项不存在');
  it.todo('M-U4 超时边界竞态：Tabulator 在超时前后完成加载均不报错、不重复建表（已由 v216-depttbl T9 覆盖，新边界 9999/10000ms）');
  it.todo('M-U5 桌面与手机共用同一 mountTable（sandbox/hq.js 事实源，twin.html 与 mobile-sections.js 两处同步）');
});
