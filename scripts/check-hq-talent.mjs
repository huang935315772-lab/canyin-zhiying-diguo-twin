#!/usr/bin/env node
/* v2.12 防漂移校验（路线 B）：只读比对 twin.html 与 sandbox 事实源 hq.js / talent.js。
 * 用法（在 twin 仓库根目录）：node scripts/check-hq-talent.mjs
 * 任一检查失败即 exit 1；全部通过 exit 0。
 *
 * 定位一律用锚点字符串，禁止写死行号。函数闭合取锚点之后第一个行首 `}`（列 0、无缩进），
 * 即函数体的闭合行——块内闭合一律带缩进，不会误判。
 * 归一化：比对前去掉段尾空行（容忍单行文末空白差，见 B3 附注：twin 3909 空行 vs sandbox 文末无空行）。
 *
 * 段 2 跳过 hq.js:77–141：77–78 是弹层基础设施注释、79–80 是 dispVal 守卫（仅 sandbox 单文件测试用，twin 里不存在），
 * 81–141 是 helpers 块（已由段 1 单独比对；其中 141 行为空行），故 hq-part1 取 1–76 + 142–206 拼接。
 * 段 4：twin 侧段首另有 `/* ================= 人才管理 ================= *\/` 一行（twin 3960），
 * sandbox talent.js 没有该行；脚本断言它存在于段首上一行，段本体从下一行（企业人才注释）起比。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const twinRoot = path.resolve(scriptDir, '..');
const twinPath = path.join(twinRoot, 'twin.html');

// 事实源：先试相对路径 <twin-repo>/../../game-dev/sandbox，不存在则用 $HOME 绝对路径。
const factRel = path.resolve(twinRoot, '..', '..', 'game-dev', 'sandbox');
const factDir = fs.existsSync(path.join(factRel, 'hq.js'))
  ? factRel
  : path.join(process.env.HOME || '', 'workspace', 'game-dev', 'sandbox');
const sbHqPath = path.join(factDir, 'hq.js');
const sbTalentPath = path.join(factDir, 'talent.js');
const mirrorHqPath = path.join(twinRoot, 'sandbox', 'hq.js');
const mirrorTalentPath = path.join(twinRoot, 'sandbox', 'talent.js');

let failures = 0;
function pass(name, detail) { console.log(`[PASS] ${name}${detail ? ' — ' + detail : ''}`); }
function fail(name, detail) {
  failures++;
  console.log(`[FAIL] ${name}${detail ? ' — ' + detail : ''}`);
}
function readLines(p, label) {
  if (!fs.existsSync(p)) { fail(label, '文件不存在：' + p); return null; }
  return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n').split('\n');
}
// 返回包含 needle 的首行下标（0-based），从 fromIdx 起找；找不到记 FAIL 并返回 -1。
function findLine(lines, needle, label, fromIdx = 0) {
  for (let i = fromIdx; i < lines.length; i++) if (lines[i].includes(needle)) return i;
  fail(label, '锚点未找到：' + JSON.stringify(needle));
  return -1;
}
// fnStartIdx 为 `function ... {` 所在行；返回其闭合行下标（第一个行首 `}`）。
function fnClose(lines, fnStartIdx, label) {
  for (let i = fnStartIdx + 1; i < lines.length; i++) {
    if (lines[i] === '}') return i;
  }
  fail(label, '未找到函数闭合行（行首 `}`）');
  return -1;
}
const norm = (ls) => { const c = [...ls]; while (c.length && c[c.length - 1].trim() === '') c.pop(); return c.join('\n'); };
const ln = (i) => '行 ' + (i + 1); // 0-based 下标 → 1-based 行号
function compare(name, aLines, bLines, aTag, bTag) {
  const a = norm(aLines), b = norm(bLines);
  if (a === b) { pass(name, `${aLines.length} 行（${aTag} ↔ ${bTag}）逐字一致`); return; }
  const al = a.split('\n'), bl = b.split('\n');
  let first = 0;
  while (first < Math.min(al.length, bl.length) && al[first] === bl[first]) first++;
  const ctx = (arr, i) => arr.slice(Math.max(0, i - 2), Math.min(arr.length, i + 3))
    .map((l, k) => '    ' + (Math.max(0, i - 2) + k + 1) + '| ' + l.slice(0, 200)).join('\n');
  fail(name, `行数 ${aTag}=${al.length} / ${bTag}=${bl.length}；首处差异在段内第 ${first + 1} 行\n  -- ${aTag} --\n${ctx(al, first)}\n  -- ${bTag} --\n${ctx(bl, first)}`);
}

const twin = readLines(twinPath, 'twin.html');
const sbHq = readLines(sbHqPath, 'sandbox hq.js');
const sbTalent = readLines(sbTalentPath, 'sandbox talent.js');
if (!twin || !sbHq || !sbTalent) { console.log(`\n[check-hq-talent] ${failures} 项失败（文件缺失）`); process.exit(1); }
console.log(`[check-hq-talent] twin=${twinPath}（${twin.length} 行） factDir=${factDir}`);

// —— 段 1 helpers：`const _assetPromises = {};` → mountTable 闭合 `}` ——
{
  const name = '段1 helpers';
  const t0 = findLine(twin, 'const _assetPromises = {};', name);
  const tFn = t0 >= 0 ? findLine(twin, 'function mountTable(sel, config, onReady, onFail) {', name, t0) : -1;
  const t1 = tFn >= 0 ? fnClose(twin, tFn, name) : -1;
  const s0 = findLine(sbHq, 'const _assetPromises = {};', name);
  const sFn = s0 >= 0 ? findLine(sbHq, 'function mountTable(sel, config, onReady, onFail) {', name, s0) : -1;
  const s1 = sFn >= 0 ? fnClose(sbHq, sFn, name) : -1;
  if (t0 >= 0 && t1 >= 0 && s0 >= 0 && s1 >= 0) {
    compare(name, twin.slice(t0, t1 + 1), sbHq.slice(s0, s1 + 1), `twin ${ln(t0)}–${ln(t1)}`, `hq.js ${ln(s0)}–${ln(s1)}`);
  }
}

// —— 段 2 hq-part1：总部头注释 → openWorkbenchMod 闭合 `}`；sandbox 取 1–76 + 128–186 拼接 ——
{
  const name = '段2 hq-part1';
  const HEAD = '/* ================= 总部管理 · 企业级组织运营系统 ================= */';
  const t0 = findLine(twin, HEAD, name);
  const tFn = t0 >= 0 ? findLine(twin, 'function openWorkbenchMod(deptId, sp) {', name, t0) : -1;
  const t1 = tFn >= 0 ? fnClose(twin, tFn, name) : -1;
  const s0 = findLine(sbHq, HEAD, name);
  const sFn = s0 >= 0 ? findLine(sbHq, 'function openWorkbenchMod(deptId, sp) {', name, s0) : -1;
  const s1 = sFn >= 0 ? fnClose(sbHq, sFn, name) : -1;
  if (t0 >= 0 && t1 >= 0 && s0 >= 0 && s1 >= 0) {
    // 跳过区 = hq.js 77–141 行（下标 76–140）：77–78 弹层基础设施注释 + 79–80 dispVal 守卫 + 81–141 helpers 块（段 1 已比）。
    const skipped = sbHq.slice(76, 141);
    if (!skipped[0].includes('弹层基础设施') || !skipped.join('\n').includes('dispVal')) fail(name, '跳过区内容与预期不符（hq.js:77 预期为弹层基础设施注释、79–80 为 dispVal 守卫），首行实际：' + skipped[0].slice(0, 120));
    else pass(name + ' 跳过区', 'hq.js:77–78 弹层基础设施注释 + 79–80 dispVal 守卫（仅 sandbox 单文件测试用，twin 无此行）+ 81–141 helpers（段 1 已比），共跳过 65 行');
    const sbSeg = [...sbHq.slice(s0, 76), ...sbHq.slice(141, s1 + 1)];
    compare(name, twin.slice(t0, t1 + 1), sbSeg, `twin ${ln(t0)}–${ln(t1)}`, `hq.js ${ln(s0)}–76 + 142–${ln(s1)}`);
  }
}

// —— 段 3 hq-fin：fin 头注释 → renderMod 闭合 `}` ——
{
  const name = '段3 hq-fin';
  const HEAD = '/* ================= 财务真实化（SIM V2 阶段 4）：报表只读真实账目 =================';
  const t0 = findLine(twin, HEAD, name);
  const tFn = t0 >= 0 ? findLine(twin, 'function renderMod(el, d, mod) {', name, t0) : -1;
  const t1 = tFn >= 0 ? fnClose(twin, tFn, name) : -1;
  const s0 = findLine(sbHq, HEAD, name);
  const sFn = s0 >= 0 ? findLine(sbHq, 'function renderMod(el, d, mod) {', name, s0) : -1;
  const s1 = sFn >= 0 ? fnClose(sbHq, sFn, name) : -1;
  if (t0 >= 0 && t1 >= 0 && s0 >= 0 && s1 >= 0) {
    const tSeg = twin.slice(t0, t1 + 1), sSeg = sbHq.slice(s0, s1 + 1);
    compare(name, tSeg, sSeg, `twin ${ln(t0)}–${ln(t1)}`, `hq.js ${ln(s0)}–${ln(s1)}`);
    // 诊断（只输出信息，不改变 FAIL 结论）：分支集合是否一致、是否仅顺序不同。
    const spOrder = (ls) => [...ls.join('\n').matchAll(/mod\.sp === '([^']+)'/g)].map((m) => m[1]);
    const tSp = spOrder(tSeg), sSp = spOrder(sSeg);
    const sameSet = tSp.length === sSp.length && [...tSp].sort().join() === [...sSp].sort().join();
    const sameOrder = tSp.join() === sSp.join();
    const sortedEq = [...tSeg].sort().join('\n') === [...sSeg].sort().join('\n');
    console.log(`[INFO] ${name} 分支诊断：twin ${tSp.length} 个分支、hq.js ${sSp.length} 个分支；集合${sameSet ? '一致' : '不一致'}、顺序${sameOrder ? '一致' : '不一致'}；逐行排序后内容${sortedEq ? '完全一致（差异仅为行顺序/分支位置）' : '仍有差异（除顺序外另有内容漂移）'}`);
    if (!sameOrder) console.log(`[INFO] ${name} 分支顺序：twin [${tSp.join(', ')}] / hq.js [${sSp.join(', ')}]`);
  }
}

// —— 段 4 talent-core：人才头注释 → 人才管理（升级）标记 ——
{
  const name = '段4 talent-core';
  const HEAD = '/* ================= 企业人才与组织成长系统 · 员工不是名字，是能力/经验/薪资/负荷/绩效 ================= */';
  const MARK = '/* ================= 人才管理（升级） ================= */';
  const t0 = findLine(twin, HEAD, name);
  if (t0 > 0 && twin[t0 - 1].includes('/* ================= 人才管理 ================= */')) {
    pass(name + ' 段首', 'twin 段首上一行为 `/* ================= 人才管理 ================= */`（仅 twin 有，sandbox 无）');
  } else if (t0 >= 0) fail(name + ' 段首', 'twin 段首上一行不是人才管理头注释，实际：' + (twin[t0 - 1] || '').slice(0, 120));
  const t1 = findLine(twin, MARK, name, t0) - 1;
  const s0 = findLine(sbTalent, HEAD, name);
  const s1 = findLine(sbTalent, MARK, name, s0) - 1;
  if (t0 >= 0 && t1 >= 0 && s0 >= 0 && s1 >= 0) {
    compare(name, twin.slice(t0, t1 + 1), sbTalent.slice(s0, s1 + 1), `twin ${ln(t0)}–${ln(t1)}`, `talent.js ${ln(s0)}–${ln(s1)}`);
  }
}

// —— 段 5 secHR：`function secHR(B, tab) {` → life.js 标记前一行的闭合 `}` ——
{
  const name = '段5 secHR';
  const t0 = findLine(twin, 'function secHR(B, tab) {', name);
  const t1 = t0 >= 0 ? fnClose(twin, t0, name) : -1;
  if (t1 >= 0 && twin[t1 + 1] && twin[t1 + 1].includes('员工自主生活与企业生态')) {
    pass(name + ' 段尾', 'twin 闭合行下一行即 life.js 标记（员工自主生活与企业生态）');
  } else if (t1 >= 0) fail(name + ' 段尾', 'twin 闭合行下一行不是 life.js 标记，实际：' + (twin[t1 + 1] || '').slice(0, 120));
  const s0 = findLine(sbTalent, 'function secHR(B, tab) {', name);
  const s1 = s0 >= 0 ? fnClose(sbTalent, s0, name) : -1;
  if (t0 >= 0 && t1 >= 0 && s0 >= 0 && s1 >= 0) {
    compare(name, twin.slice(t0, t1 + 1), sbTalent.slice(s0, s1 + 1), `twin ${ln(t0)}–${ln(t1)}`, `talent.js ${ln(s0)}–${ln(s1)}`);
  }
}

// —— 段 6 否定检查（只查 twin.html）——
{
  const name = '段6 否定检查';
  const twinText = twin.join('\n');
  const count = (s) => twinText.split(s).length - 1;
  const nModIx = count('modIx');
  if (nModIx === 0) pass(name + ' modIx', 'twin.html 中出现 0 次（hq 版 deptWorkbench 的 modIx 未漏进 twin）');
  else fail(name + ' modIx', `twin.html 中出现 ${nModIx} 次，预期 0 次`);
  const nDeptWB = count('function deptWorkbench');
  if (nDeptWB === 1) pass(name + ' deptWorkbench', 'twin.html 中定义 1 次（wb.js 版 navIx；hq 版未重复拼入）');
  else fail(name + ' deptWorkbench', `twin.html 中定义 ${nDeptWB} 次，预期 1 次`);
  // dishes 分支内须有 dishWorkbenchHome 接线：取 dishes 分支起至下一 `if (mod.sp ===` 止。
  const branchHas = (sp, needle) => {
    const i0 = twinText.indexOf(`if (mod.sp === '${sp}') {`);
    if (i0 < 0) return '分支未找到';
    const i1 = twinText.indexOf("if (mod.sp === '", i0 + 10);
    return twinText.slice(i0, i1 < 0 ? undefined : i1).includes(needle) ? 'ok' : '缺失';
  };
  const d1 = branchHas('dishes', 'dishWorkbenchHome(el, d, mod)');
  if (d1 === 'ok') pass(name + ' dishes 接线', 'dishes 分支内含 dishWorkbenchHome(el, d, mod)');
  else fail(name + ' dishes 接线', 'dishes 分支内 ' + d1 + '：dishWorkbenchHome(el, d, mod)');
  const d2 = branchHas('finreport', 'REPLAYUI.dayListButtonHTML');
  if (d2 === 'ok') pass(name + ' finreport 回看', 'finreport 分支内含 REPLAYUI.dayListButtonHTML');
  else fail(name + ' finreport 回看', 'finreport 分支内 ' + d2 + '：REPLAYUI.dayListButtonHTML');
  // secHR 离职风险行须含 data-prof span：取 secHR 段内“离职风险”行检查。
  const secHRStart = twinText.indexOf('function secHR(B, tab) {');
  const riskIdx = twinText.indexOf('离职风险', secHRStart);
  const riskLine = riskIdx >= 0 ? twinText.slice(riskIdx, twinText.indexOf('\n', riskIdx)) : '';
  if (riskLine.includes("data-prof")) pass(name + ' secHR 风险行', '离职风险行含 data-prof span（点击姓名开档案）');
  else fail(name + ' secHR 风险行', '离职风险行缺少 data-prof span');
}

// —— 段 7 镜像检查：twin-repo/sandbox 与 game-dev/sandbox 的 md5 一致 ——
{
  const name = '段7 镜像检查';
  const md5 = (p) => crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
  for (const [file, a, b] of [['hq.js', mirrorHqPath, sbHqPath], ['talent.js', mirrorTalentPath, sbTalentPath]]) {
    if (!fs.existsSync(a)) { fail(`${name} ${file}`, '镜像不存在：' + a); continue; }
    if (!fs.existsSync(b)) { fail(`${name} ${file}`, '事实源不存在：' + b); continue; }
    const ma = md5(a), mb = md5(b);
    if (ma === mb) pass(`${name} ${file}`, `md5 一致 ${ma}`);
    else fail(`${name} ${file}`, `md5 不一致：镜像 ${ma} vs 事实源 ${mb}（须由集成组同步镜像后再拼版）`);
  }
}

console.log(`\n[check-hq-talent] ${failures === 0 ? '全部通过' : failures + ' 项失败'}（失败 exit 1）`);
process.exit(failures === 0 ? 0 : 1);
