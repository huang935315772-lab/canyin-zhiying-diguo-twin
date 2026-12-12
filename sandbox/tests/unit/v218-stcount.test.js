/* v2.18 #stCount 计数单元骨架（修复 b）。
 * 定案已到（v218-scope §2.2）：选 B——不补事实源，只做浏览器级覆盖
 * （tests/e2e/v218-mobile-verify.mjs B1–B3：8 行/搜广州 2 行/清空恢复）。
 * secStores / applyStoreFilter 不在 sandbox 事实源里——只存在于
 * twin-repo/twin.html:2434-2456 与 twin-repo/mobile-sections.js:771-793
 * （提取段）；sandbox/suite.js 的 secStores 是归档快照，不动。
 * 修法（集成组改 twin.html 手工区）：onReady 包一层订阅 dataFiltered 事件
 * 再调 applyStoreFilter；applyStoreFilter 内加守卫（无过滤条件且计数为 0
 * 时不覆写，有过滤的真 0 照写）。两改动缺一不可。
 * 跑法：cd sandbox && npx vitest run tests/unit/v218-stcount.test.js
 *   （it.todo 只报待办，不红不绿；断言在浏览器侧 B1–B3。）
 */
import { describe, it } from 'vitest';

describe('v2.18 #stCount 计数与实际行数一致（修复 b）', () => {
  it.todo('B-U1 行未 active 时计数回落 list.length：8 行表建好后 #stCount 为「共 8 家门店」，而非「共 0 家门店」（浏览器侧 B1 覆盖）');
  it.todo('B-U2 搜索过滤后计数跟随过滤结果：搜「广州」2 行时 #stCount 为「共 2 家门店」（浏览器侧 B2 覆盖）');
  it.todo('B-U3 清空搜索恢复全量计数：8 行时 #stCount 回到「共 8 家门店」（浏览器侧 B3 覆盖）');
  it.todo('B-U4 跨端新店后计数更新：PC 开 1 家店后手机端 9 行时 #stCount 为「共 9 家门店」（浏览器侧覆盖，见 v218-mobile-verify 跨端段）');
  it.todo('定案（已定，见 v218-scope §2.2）：选 B，不补事实源，只做浏览器级覆盖 B1–B3');
});
