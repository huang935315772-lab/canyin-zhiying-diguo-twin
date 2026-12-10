/* 新模块（七系统）加载清单 —— 独立文件，不改变 harness.js 的既有行为。
 *
 * 背景：harness.js 的 LOAD_ORDER 只含旧九文件（store/hq/wb/talent/expand/appr/
 * cross/proj/life），现有 218 个 Vitest 用例都建立在它之上。本文件在其之上
 * 追加七个新目录的 16 个文件，供统一测试阶段的新用例使用；旧用例不 import
 * 本文件则行为完全不变。
 *
 * 启用方式（正式测试阶段）：
 *   import { createGameWithNewMods, NEWMOD_LOAD_ORDER } from './newmods-harness.js';
 *   const g = createGameWithNewMods();   // = createGame() 后按清单顺序加载新模块
 *   ev(g, 'bankCreditScore()');          // 之后 ev/put 用法与 harness.js 相同
 * 或对已有 ctx 增量加载：loadNewMods(ctx)。
 *
 * 加载顺序说明：
 *   credit → bank（bank 读 credit 的 GAME.sel.creditBankFeed，credit 只供事实、
 *   二者均为 typeof 守卫，顺序颠倒也能加载，但按依赖方向排）→ competition →
 *   customer → dish → capital → finance 十文件（用户定死顺序：
 *   accounting → ledger → statements → adjustments → forecast → wacc → dcf →
 *   multiples → valuation → valuation-report；finance 十文件是原 valuation.js
 *   的拆分，函数同名同体，后加载的同名定义覆盖先前的，顺序不可乱）。
 *
 * 桩说明（2026-12-04 试加载结论，详见 team-prep/testing/trial-load-report.md）：
 *   - 加载期：不需要任何新桩。16 个文件在「只有 harness 既有桩」与「既有桩 +
 *     旧九文件」两种模式下全部干净加载，七个 *_READY 旗全部为 true。新模块
 *     普遍用 typeof GAME/SIM 守卫 + try/catch，对缺席的宿主全局量静默降级。
 *   - 运行期：状态类函数依赖 store.js 的 GAME（唯一状态源）。只加载新模块、
 *     不加载 store.js 时，capState()/dishState() 等每次返回全新种子、状态不
 *     跨调用保留——所以功能测试一律走 createGameWithNewMods()（含旧九文件）。
 *   - SIM 桩：新模块的日推进靠订阅 GAME 'time' 事件自跑，不直接要求 SIM
 *     全局量；需要验 SIM 注入口（repFactor / rivalPressureFactor / menuF）
 *     时再单独加载 sim.js 并按各 SPLICE 文档接线，不在本清单内。
 */
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const NEWMOD_LOAD_ORDER = [
  'credit/credit.js',
  'bank/bank.js',
  'competition/rivals.js',
  'customer/customers.js',
  'dish/dishes.js',
  'dish/dish-ui.js', // v2.2 操作入口（dishWorkbenchHome / dishUIAction），只读 dishes 域 + 调 mut
  'capital/capital.js',
  'finance/accounting.js',
  'finance/ledger.js',
  'finance/statements.js',
  'finance/adjustments.js',
  'finance/forecast.js',
  'finance/wacc.js',
  'finance/dcf.js',
  'finance/multiples.js',
  'finance/valuation.js',
  'finance/valuation-report.js',
];

/** 把七个新模块按清单顺序加载进一个已有的 vm 上下文。返回逐文件结果数组。 */
export function loadNewMods(ctx) {
  const results = [];
  for (const f of NEWMOD_LOAD_ORDER) {
    try {
      runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f });
      results.push({ file: f, ok: true });
    } catch (e) {
      results.push({ file: f, ok: false, error: String(e && e.message || e) });
    }
  }
  return results;
}

/** 完整游戏 + 新模块：先走 harness.js 的 createGame()（旧九文件），再加载新模块。 */
export function createGameWithNewMods() {
  const ctx = createGame();
  const results = loadNewMods(ctx);
  const bad = results.filter(r => !r.ok);
  if (bad.length) throw new Error('新模块加载失败：' + bad.map(r => r.file + '（' + r.error + '）').join('；'));
  return ctx;
}

export { createContext };
