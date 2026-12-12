/* v2.18 原型 mobile-verify 前置检查（修复 e，node-only，不开浏览器）：
 * 背景：原型（ui-framework/prototype，twin.html v1.6）上 mobile-verify 无法跑，
 * 文件级已确认两个根因（均无需浏览器即可复核）：
 *   P1 重复声明致解析失败：prototype/mobile.html 先加载 sandbox/hq.js（第 941 行，
 *      hq.js:81 `const _assetPromises = {}`、hq.js:115 `let _tableSeq = 0`），
 *      再加载 mobile-sections.js（第 986 行），后者第 412 行又声明
 *      `const _assetPromises`、第 446 行又声明 `let _tableSeq`，同页两次声明
 *      同名顶层量 → SyntaxError，整个 mobile-sections.js 解析失败、手机端全灭。
 *      （单文件 node --check 能过，错只在两文件同页加载时出现；twin-repo 侧
 *      v2.15/v2.16 重提时已去重这两行，故 twin-repo 不受影响。）
 *   P2 原型 secAnalysis 调用的符号须有定义：同步前原型是 v1.6 旧实现
 *      （secAnalysis 自渲染，不调 secMonthPL）；同步后原型与 twin-repo 同款，
 *      调 secMonthPL/secPLDisplay/secWan，且三函数已补提（各 1 定义）。
 * 本脚本只做文件级断言（P1/P2），浏览器全量部分 P3 按 v218-scope §4.4：
 *   定案 A 已定且同步已做（twin-repo/mobile-sections.js 字节拷贝到原型，
 *   两份 md5 一致 d13bd0209dfe22ad710e89ffc152ca0a）：待跑 mobile-verify 全量
 *   （MOBILE_URL=http://127.0.0.1:8896/mobile.html，原型 8896），
 *   手机端本体用例按 v2.17 twin-repo 90/93 基线计分（经营分析 3 项须由 0 变过），
 *   跨端存档用例若因电脑端 v1.6 滞后失败则单独列出、不计入本体得分；
 *   壳代差过大导致解析期以外大面积失败时回退（恢复 v1.6 旧文件，见 §4.3）。
 * 用法：cd sandbox && node tests/e2e/v218-prototype-precheck.mjs
 *   退出 0 = 前置检查全过；退出 1 = 仍有未修项（当前预期：P1/P2 均红）。
 */
import fs from 'node:fs';

const PROTO = '/home/hatch/workspace/game-dev/ui-framework/prototype';
const SB = '/home/hatch/workspace/game-dev/sandbox';
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
function skip(name, detail = '') {
  results.push({ name, ok: null, detail });
  console.log('  ⏭️  ' + name + (detail ? ' — ' + detail : ''));
}

const hq = fs.readFileSync(SB + '/hq.js', 'utf8');
const mobSec = fs.readFileSync(PROTO + '/mobile-sections.js', 'utf8');
const mobHtml = fs.readFileSync(PROTO + '/mobile.html', 'utf8');

// P1：加载顺序下（hq.js 在前、mobile-sections.js 在后）无重复顶层声明。
// 注意：mobile.html 注释里也出现 mobile-sections.js 字样，须按 script src 锚定顺序。
const hqDecls = ['const _assetPromises', 'let _tableSeq'].filter(d => hq.includes(d));
const mobDecls = ['const _assetPromises', 'let _tableSeq'].filter(d => mobSec.includes(d));
const dup = hqDecls.filter(d => mobDecls.includes(d));
const hqPos = mobHtml.indexOf('src="sandbox/hq.js"');
const mobPos = mobHtml.indexOf('src="mobile-sections.js"');
const orderOk = hqPos >= 0 && mobPos >= 0 && hqPos < mobPos;
check('P1 原型 mobile-sections.js 与 hq.js 无重复顶层声明（_assetPromises/_tableSeq）',
  orderOk && dup.length === 0,
  !orderOk ? 'mobile.html 加载顺序异常（hq.js 不在 mobile-sections.js 之前）'
    : dup.length ? '重复声明：' + dup.join('、') + '（hq.js 与 mobile-sections.js 各一份，同页必 SyntaxError）'
    : '两文件声明无重叠');

// P2：原型 secAnalysis 调用的 twin 专属符号须有定义。
// 同步前原型是 v1.6 旧实现（secAnalysis 自渲染，不调 secMonthPL）；
// 同步后（§4.2 字节拷贝，md5 与 twin-repo 一致）原型 secAnalysis 与
// twin-repo 同款，调 secMonthPL/secPLDisplay/secWan，且三函数已补提。
// 判定：无调用即过；有调用时须有定义，否则调到即报未定义。
const hasDef = /function secMonthPL/.test(mobSec) && /function secPLDisplay/.test(mobSec) && /function secWan/.test(mobSec);
const hasCall = mobSec.includes('secMonthPL()') || mobSec.includes('secPLDisplay(');
check('P2 原型 secAnalysis 调用的 secMonthPL/secPLDisplay 有定义（无未定义符号风险）',
  !hasCall || hasDef,
  hasDef ? '三函数已定义（与 twin-repo 同步后补提）' : hasCall ? '有调用、无定义（调到即报 secMonthPL is not defined）' : '无调用、无定义（v1.6 旧实现自渲染）');

skip('P3 原型跑通 mobile-verify.mjs 全量（MOBILE_URL=8896 原型 mobile.html）',
  'TODO(待跑)：v218-scope §4.4 已定案（同步已做，md5 d13bd020…一致）；全量约 50 分钟，本轮未跑，跑后按 §4.4 分开计分（本体 vs 跨端）');

const failed = results.filter(r => r.ok === false);
const skipped = results.filter(r => r.ok === null);
console.log(`[v218-prototype-precheck] ${results.length - failed.length - skipped.length} 通过 / ${failed.length} 失败 / ${skipped.length} 待定案（共 ${results.length} 项）`);
if (failed.length) {
  console.log('[v218-prototype-precheck] ❌ 未通过：' + failed.map(r => r.name).join('；'));
  process.exit(1);
}
console.log('[v218-prototype-precheck] ✅ 前置检查通过');
process.exit(0);
