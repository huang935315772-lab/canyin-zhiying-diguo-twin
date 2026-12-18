// build-v24.mjs — V24 迁移构建脚本（D 线）
// 用法：node build-v24.mjs [--force]
// 输入（只读，构建不改写任何源文件）：
//   游戏 V23  ~/workspace/game-repo/index.html
//   twin 原型 ~/workspace/game-dev/ui-framework/prototype/twin.html
//   sandbox 模块 store/sim/expand/talent/life（0-diff 段全新拼入）
//   sandbox/twinsave.js（C 线，整文件拼入）
//   sandbox/bridge.js（A 线，整文件拼入，含顶部常量 BRIDGE_*；安装见适配器启动）
// 输出：~/workspace/game-dev/sandbox/build-out/v24-index.html + v24-build-manifest.json
// 幂等：输出不含时间戳；重跑先校验输入哈希，游戏源哈希变化时拒绝（--force 重新基线）。
//
// 关键设计结论（侦察实测，见汇报）：
//  1. twin.html 内联大脚本已是 sandbox 模块的拼接产物：store/sim/expand/talent/life
//     与源文件 0-diff；hq/wb/cross/proj/appr 在 twin 侧有后于源文件的集成修正
//     （密集表格 secHQ、crossProj 走 projAll()、proj 补 APPR 状态同步），全新拼入会回退
//     修正，故这 5 段保留 twin 侧文本，只做漂移覆盖率检查。
//  2. twinsave.js 用裸全局量（EMP/APPR/PLANS/GAME/seed*）读写 twin 状态，故 twin 包
//     不包 IIFE；col-0 顶层声明交集检查（游戏 1471 vs twin 213）为空，无命名冲突。
//     游戏的 setSpeed/pause/phaseOf/$ 是闭包内函数而非全局，twin 顶层同名定义不冲突。
//  3. 游戏地图模块是 IIFE：ensureLoaded/myCities/gameClock/startSync 均为私有，
//     twin 无法直接调用；改走等价实现：__MAP_BASE__（游戏已公开）+ 按需加载（防重复）+
//     myCities/gameClock 同款算法复刻；CITYREAL.open 用 openCity 算法（rev=店数×25，score 85）。
//  4. 静态 vendor 引用全部改动态：echarts/tabulator/china.js/tabulator.css 由适配器
//     用 BASE 异步加载（twin 点击时才用，无解析期依赖）；maplibre.css 与 landmarks
//     的 importmap 由游戏 ensureLoaded 负责，twin 不重复建 importmap、不重复 loadJs 地图库。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../game-repo');
const PROTO = path.resolve(HERE, '../ui-framework/prototype');
const OUT_DIR = path.resolve(HERE, 'build-out');
const GAME_PATH = path.join(REPO, 'index.html');
const TWIN_PATH = path.join(PROTO, 'twin.html');
const TWINSAVE_PATH = path.join(HERE, 'twinsave.js');
const BRIDGE_PATH = path.join(HERE, 'bridge.js');
const MANIFEST_PATH = path.join(OUT_DIR, 'v24-build-manifest.json');
const FORCE = process.argv.includes('--force');

const sha256 = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const fail = (m) => { console.error('[build-v24] FAIL: ' + m); process.exit(1); };
const log = (m) => console.log('[build-v24] ' + m);
function assertOnce(hay, needle, what) {
  const n = hay.split(needle).length - 1;
  if (n !== 1) fail(`${what}: anchor found ${n}× (want 1): ${JSON.stringify(needle.slice(0, 120))}`);
}
function replaceOnce(hay, needle, repl, what) {
  assertOnce(hay, needle, what);
  return hay.split(needle).join(repl); // split/join: replacement text may contain $' etc.
}
const normLines = (s) => { const a = s.split('\n').map((l) => l.replace(/\s+$/, '')); while (a.length && a[a.length - 1] === '') a.pop(); return a; }; // 尾部空行全部去掉：twin 段尾常多一个空行，语义无关

fs.mkdirSync(OUT_DIR, { recursive: true });
const gameSrc = fs.readFileSync(GAME_PATH, 'utf8');
const twinSrc = fs.readFileSync(TWIN_PATH, 'utf8');
const twinsaveSrc = fs.readFileSync(TWINSAVE_PATH, 'utf8');
const bridgeSrc = fs.readFileSync(BRIDGE_PATH, 'utf8');
const gameSha = sha256(gameSrc), twinSha = sha256(twinSrc), twinsaveSha = sha256(twinsaveSrc), bridgeSha = sha256(bridgeSrc);
log(`inputs: game ${Buffer.byteLength(gameSrc, 'utf8')} bytes sha ${gameSha.slice(0, 12)} | twin ${Buffer.byteLength(twinSrc, 'utf8')} bytes sha ${twinSha.slice(0, 12)} | twinsave ${Buffer.byteLength(twinsaveSrc, 'utf8')} bytes sha ${twinsaveSha.slice(0, 12)} | bridge ${Buffer.byteLength(bridgeSrc, 'utf8')} bytes sha ${bridgeSha.slice(0, 12)}`);
if (fs.existsSync(MANIFEST_PATH) && !FORCE) {
  const man = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  if (man.gameSha256 && man.gameSha256 !== gameSha) fail(`game source changed since last build (manifest ${man.gameSha256.slice(0, 12)} vs now ${gameSha.slice(0, 12)}). Refusing to build on a changed V23 source; re-run with --force to re-baseline.`);
  if (man.twinSha256 && man.twinSha256 !== twinSha) log('note: twin.html changed since last build; rebuilding from new twin.');
}
const bridgeExists = true;
log('bridge.js delivered (A-line) — splicing whole file incl. top constants.');

// ---------- 0. 顶层声明冲突检查（col-0 声明交集必须为空） ----------
function col0Decls(src) {
  const out = new Set();
  for (const m of src.matchAll(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)/gm)) out.add(m[1]);
  for (const m of src.matchAll(/^function\s+([A-Za-z_$][\w$]*)\s*\(/gm)) out.add(m[1]);
  return out;
}
const gameDecls = col0Decls(gameSrc);

// ---------- 1. twin <style> 抽取 + 作用域限定 ----------
const styleStart = twinSrc.indexOf('<style>');
const styleEnd = twinSrc.indexOf('</style>');
if (styleStart < 0 || styleEnd < 0) fail('twin <style> not found');
const twinCssRaw = twinSrc.slice(styleStart + '<style>'.length, styleEnd);

// CSS 作用域：twin 节点分两处——#twin 内 + body 级兄弟节点（#sheetWrap/#toast/#evPanel/
// #rotateHint/#btnMenu/#btnCity）。类选择器一律挂 body.v24-desktop 前缀（手机模式下
// body 无此类名，规则自然失效；桌面模式下游戏 UI 已 display:none，规则碰不到游戏节点）。
// #id 选择器保持原样（174 个 twin id 与游戏 0 冲突）；:root 变量改挂到 twin 节点集合上；
// 全局 * / html / body 规则中和（游戏拥有页面，twin 不得改 body 背景与 overflow）。
const SCOPE_VARS = '#twin, #sheetWrap, #toast, #evPanel, #rotateHint, #btnMenu, #btnCity';
const SCOPE_STAR = '#twin *, #sheetWrap *, #toast *, #evPanel *, #rotateHint *';
const cssStats = { kept: 0, prefixed: 0, dropped: 0, media: 0 };
function transformSelectorList(prelude) {
  const parts = prelude.split(',').map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const sel of parts) {
    if (sel.startsWith(':root')) { out.push(SCOPE_VARS); cssStats.prefixed++; continue; }
    if (sel === '*') { out.push(SCOPE_STAR); cssStats.prefixed++; continue; }
    if (sel === 'html' || sel === 'body' || sel === 'html, body') return null; // 丢弃整条规则
    if (/^(#twin|#crFull|#crBar|#crLayers|#crSheet|\.maplibregl)/.test(sel)) { out.push(sel); cssStats.kept++; continue; }
    if (/^(#toast|#evPanel|#sheetWrap|#sheet|#rotateHint|#btnMenu|#btnCity|\.mFab)/.test(sel)) { out.push(sel); cssStats.kept++; continue; }
    if (sel.startsWith('#')) { out.push(sel); cssStats.kept++; continue; } // 其余 #id：唯一，无冲突
    out.push('body.v24-desktop ' + sel); cssStats.prefixed++;
  }
  return out.join(', ');
}
// 小型 CSS 解析器：按 {} 分规则，跳过注释与字符串，@media 递归处理。
function scopeCss(css) {
  let i = 0; const n = css.length; let out = '';
  function skipWsComments() { while (i < n) { if (css.startsWith('/*', i)) { const e = css.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; } else if (/\s/.test(css[i])) i++; else break; } }
  function readUntilBrace() { // 读 prelude（含注释），停在 { 或结束
    let s = '';
    while (i < n && css[i] !== '{') {
      if (css.startsWith('/*', i)) { const e = css.indexOf('*/', i + 2); s += css.slice(i, e < 0 ? n : e + 2); i = e < 0 ? n : e + 2; }
      else { s += css[i]; i++; }
    }
    return s;
  }
  function readBlock() { // i 停在 { 上；返回平衡的块内容（不含外层括号），i 停在 } 之后
    let depth = 0; const start = i;
    while (i < n) {
      if (css.startsWith('/*', i)) { const e = css.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
      const ch = css[i];
      if (ch === '"' || ch === "'") { const q = ch; i++; while (i < n && css[i] !== q) { if (css[i] === '\\') i++; i++; } i++; continue; }
      if (ch === '{') depth++;
      if (ch === '}') { depth--; i++; if (depth === 0) return css.slice(start + 1, i - 1); continue; }
      i++;
    }
    return css.slice(start + 1);
  }
  while (true) {
    skipWsComments();
    if (i >= n) break;
    const preludeRaw = readUntilBrace();
    if (i >= n) { out += preludeRaw; break; }
    const block = readBlock();
    const prelude = preludeRaw.trim();
    if (prelude.startsWith('@media')) {
      cssStats.media++;
      out += prelude + ' {' + scopeCss(block) + '}\n';
      continue;
    }
    if (prelude.startsWith('@')) { out += prelude + ' {' + block + '}\n'; continue; } // 其它 at-rule 原样
    // 剥掉 prelude 里的注释再判断（注释本身保留在输出里）
    const preludeNoComment = prelude.replace(/\/\*.*?\*\//g, '').trim();
    if (preludeNoComment === 'body') {
      // body 规则：只留字体/颜色到 twin 作用域，背景与 overflow 丢弃
      const decls = block.split(';').map((d) => d.trim()).filter((d) => /^(font-family|color|font-variant-numeric)\s*:/.test(d));
      if (decls.length) { out += SCOPE_VARS + ' {\n  ' + decls.join(';\n  ') + ';\n}\n'; cssStats.prefixed++; }
      else cssStats.dropped++;
      continue;
    }
    const mapped = transformSelectorList(preludeNoComment);
    if (mapped === null) { cssStats.dropped++; continue; }
    out += mapped + ' {' + block + '}\n';
  }
  return out;
}
const twinCssScoped = scopeCss(twinCssRaw);
log(`css scoped: kept=${cssStats.kept} prefixed=${cssStats.prefixed} dropped=${cssStats.dropped} mediaBlocks=${cssStats.media}`);

// ---------- 2. 模式切换 CSS（隐藏规则） ----------
// 游戏 body 顶层子元素（实测）：#appRoot（全部游戏 UI）、#rtMask、#rtDrawer、
// #dctCloudBtn、#dctCloudPanel + scripts/styles；游戏运行时还追加 #dctMapBtn、
// #dctMapPick、临时下载 <a>/<textarea>。桌面规则用 > :not(...) 白名单一次性覆盖。
// twin body 顶层子元素（实测）：#twin、#btnMenu、#btnCity、#rotateHint、#toast、
// #evPanel、#sheetWrap；运行时追加 #crFull（cityreal）、#sheetToast（toastMsg）。
// #crFull 在手机模式下不隐藏：游戏自家地图入口也用它。
const MODE_CSS = `/* V24 模式切换：桌面 twin / 手机原游戏 UI（二者只显示其一） */
body.v24-desktop > :not(#twin):not(#btnMenu):not(#btnCity):not(#rotateHint):not(#toast):not(#evPanel):not(#sheetWrap):not(#crFull):not(#sheetToast):not(script):not(style):not(link) { display: none !important; }
body.v24-mobile #twin, body.v24-mobile #btnMenu, body.v24-mobile #btnCity, body.v24-mobile #rotateHint, body.v24-mobile #toast, body.v24-mobile #evPanel, body.v24-mobile #sheetWrap, body.v24-mobile #sheetToast { display: none !important; }
/* B2（F 线）：手机隐藏规则补 #crFull——但只在 twin 地图开着时（body 带 v24-twinmap，__v24BootMap
 * 在 CITYREAL.open 成功后挂上、closeTwinMap 摘下）。无条件隐藏会把游戏自己在手机上开的地图
 * 也盖掉（§3 要求游戏原地图入口可用）；twin 地图切回手机时该类仍在，CSS 立即隐藏，不依赖 JS。 */
body.v24-mobile.v24-twinmap #crFull { display: none !important; }
`;

// ---------- 3. twin body 抽取 ----------
const bodyStart = twinSrc.indexOf('<div id="twin">');
const vendorTag = '<script src="vendor/echarts.min.js"></script>';
const bodyEnd = twinSrc.indexOf(vendorTag);
if (bodyStart < 0 || bodyEnd < 0) fail('twin body span not found');
let twinBody = twinSrc.slice(bodyStart, bodyEnd);
// 顶栏设置齿轮：原先无 id、无 handler；给 id，供适配器接 openSheet('settings')
twinBody = replaceOnce(twinBody, '<button class="tbtn" title="设置">⚙</button>', '<button class="tbtn" id="btnTwinSettings" title="设置">⚙</button><button class="tbtn" id="btnTwinMap" title="关闭地图">🗺</button>', 'twin gear button');
// B1（F 线）：顶栏加关地图入口——地图降到 #twin 之下后，地图自带的 #crBar「← 返回地图」按钮被顶栏盖住，
// 桌面用户须有自己的开关：关 → 安全关闭（closeTwinMap 墙钟逻辑），开 → 重新 bootMap。
// skyline 图片（F5，v24-7）：twin 原型用 assets/skyline.jpg（文件只在原型 assets/ 下，游戏仓库无）；
// 改写为 data-src="map-assets/skyline.jpg"（与 vendor 引用改走 map-assets/vendor/ 同一方式），
// 文件随仓库 map-assets/ 发布。原始 HTML 里不再有会 404 的 src 属性——浏览器预加载扫描器在
// 解析到 <img> 时即按 src 发请求、先于任何位于 img 之后的脚本执行（F4 实测：事后改写 src 只能
// 修显示、消不掉归档副本 /versions/v24/map-assets/skyline.jpg 的 404），故改用 data-src：
// 解析期什么都不取，紧跟 twin body 的 F5 脚本在解析末尾按当前路径算出正确路径再设 src。
// data URI 不用：会胀大 6.1MB 单文件且两张图重复内联两份；也不为归档副本另造文件，
// 一个构建产出同时服务根目录与归档两个位置。
if (twinBody.split('src="assets/skyline.jpg"').length - 1 !== 2) fail('twin skyline refs != 2 (want 2 <img src>)');
twinBody = twinBody.split('src="assets/skyline.jpg"').join('data-src="map-assets/skyline.jpg"');
if (twinBody.includes('src="assets/skyline.jpg"')) fail('twin skyline rewrite left an unrewritten src="assets/skyline.jpg"');
if (twinBody.includes(' src="map-assets/skyline.jpg"')) fail('twin skyline rewrite left a src that can 404');
log('rewrite: 2 × src="assets/skyline.jpg" -> data-src="map-assets/skyline.jpg" (twin body, F5)');
if (twinBody.includes('vendor/') || twinBody.includes('data.js')) fail('twin body span unexpectedly contains vendor refs');

// ---------- 4. twin 大脚本抽取 ----------
const chinaTag = '<script src="china.js"></script>';
const bigScriptOpen = twinSrc.indexOf('<script>', twinSrc.indexOf(chinaTag));
const bigScriptClose = twinSrc.indexOf('</script>', bigScriptOpen);
if (bigScriptOpen < 0 || bigScriptClose < 0) fail('twin big script not found');
let bundle = twinSrc.slice(bigScriptOpen + '<script>'.length, bigScriptClose);
const bundleDecls = col0Decls(bundle);
const collide = [...bundleDecls].filter((d) => gameDecls.has(d));
if (collide.length) fail('top-level declaration collision with game: ' + collide.join(', '));
const twinsaveDecls = col0Decls(twinsaveSrc);
const collide2 = [...twinsaveDecls].filter((d) => gameDecls.has(d) || bundleDecls.has(d));
if (collide2.length) fail('twinsave declaration collision: ' + collide2.join(', '));
const bridgeDecls = col0Decls(bridgeSrc);
const collide3 = [...bridgeDecls].filter((d) => gameDecls.has(d) || bundleDecls.has(d));
if (collide3.length) fail('bridge declaration collision: ' + collide3.join(', '));
log(`bundle ${bundle.length} chars; col-0 decls: twin ${bundleDecls.size}, game ${gameDecls.size}, intersection 0; twinsave decls ${twinsaveDecls.size}, collisions 0; bridge decls ${bridgeDecls.size}, collisions 0`);

// ---------- 5. 模块段：0-diff 全新拼入 5 个；其余保留 twin 文本并做漂移检查 ----------
function readModule(name) {
  const p = path.join(HERE, name);
  const src = fs.readFileSync(p, 'utf8');
  return { name, src, sha: sha256(src) };
}
function spliceFresh(bundleText, startMarker, endMarker, mod, what) {
  const s = bundleText.indexOf(startMarker);
  const e = bundleText.indexOf(endMarker, s);
  if (s < 0 || e < 0) fail(`${what}: span markers not found`);
  const cur = bundleText.slice(s, e);
  const a = normLines(cur), b = normLines(mod.src);
  const same = a.length === b.length && a.every((l, i) => l === b[i]);
  if (!same) {
    const twinMtime = fs.statSync(TWIN_PATH).mtimeMs;
    const modMtime = fs.statSync(path.join(HERE, mod.name)).mtimeMs;
    if (modMtime <= twinMtime) {
      let first = -1;
      for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i] !== b[i]) { first = i; break; } }
      fail(`${what}: twin span drifted from sandbox/${mod.name} at line ${first + 1} (twin=${JSON.stringify((a[first] || '').slice(0, 80))} sandbox=${JSON.stringify((b[first] || '').slice(0, 80))}). Twin is newer; do not silently regress twin-side fixes; reconcile manually.`);
    }
    const setA = new Set(a), setB = new Set(b);
    const added = b.filter((l) => !setA.has(l));
    const removed = a.filter((l) => !setB.has(l));
    log(`WARN ${what}: sandbox/${mod.name} is NEWER than twin.html; splicing fresh (${added.length} lines added, ${removed.length} removed vs twin span):`);
    for (const dl of removed.slice(0, 15).map((l) => '- ' + l).concat(added.slice(0, 15).map((l) => '+ ' + l))) log('    ' + dl.slice(0, 200));
    driftNotes.push(`${mod.name}: spliced fresh despite drift (sandbox newer than twin; ${added.length} added / ${removed.length} removed lines)`);
  }
  log(`splice fresh: ${what} (${b.length} lines, 0-diff)`);
  return bundleText.slice(0, s) + mod.src.replace(/\n+$/, '\n') + bundleText.slice(e);
}
function driftCoverage(regionText, mod, threshold, what) {
  const regionLines = new Set(normLines(regionText).filter((l) => l.trim() !== ''));
  const modLines = normLines(mod.src).filter((l) => l.trim() !== '');
  const hit = modLines.filter((l) => regionLines.has(l)).length;
  const cov = hit / modLines.length;
  log(`drift check: ${what}: ${hit}/${modLines.length} lines present (${(cov * 100).toFixed(0)}%, threshold ${(threshold * 100).toFixed(0)}%)`);
  if (cov < threshold) fail(`${what}: coverage ${(cov * 100).toFixed(0)}% below threshold — twin span drifted, reconcile manually.`);
  return cov;
}
const modStore = readModule('store.js');
const modSim = readModule('sim.js');
const modExpand = readModule('expand.js');
const modTalent = readModule('talent.js');
const modLife = readModule('life.js');
const modHq = readModule('hq.js');
const modWb = readModule('wb.js');
const modCross = readModule('cross.js');
const modProj = readModule('proj.js');
const modAppr = readModule('appr.js');
const moduleHashes = {};
for (const m of [modStore, modSim, modExpand, modTalent, modLife, modHq, modWb, modCross, modProj, modAppr]) moduleHashes[m.name] = m.sha;

const driftNotes = [];
bundle = spliceFresh(bundle,
  '/* ================= 中央数据仓 GAME · 统一数据架构',
  '/* ================= /中央数据仓 GAME',
  modStore, 'store.js');
bundle = spliceFresh(bundle,
  '/* ================= 实时模拟引擎 SIM · 连续运转的机器',
  '/* ---- 引擎接入：绑定门店与时钟',
  modSim, 'sim.js');
bundle = spliceFresh(bundle,
  '/* ================= 扩张计划 · 跨部门协作流程',
  '/* ================= 总部 · 8 大跨部门管理系统',
  modExpand, 'expand.js');
bundle = spliceFresh(bundle,
  '/* ================= 企业人才与组织成长系统',
  '/* ================= 员工自主生活与企业生态',
  modTalent, 'talent.js');
bundle = spliceFresh(bundle,
  '/* ================= 员工自主生活与企业生态',
  '/* ================= 实时模拟引擎 SIM · 已并入 twin',
  modLife, 'life.js');

// 保留 twin 文本的段（twin 侧有后于源文件的集成修正，全新拼入会回退）：
//  hq/wb：总部管理区 1151–1522 行，含密集表格版 secHQ（不用 hq.js 旧卡片墙版）
//  cross：twin 侧 crossProj 改走 projAll()；proj：补 APPR 状态同步行；
//  appr：twin 侧多一行 leadRole 定义。只做覆盖率漂移检查。
function regionBetween(a, b) {
  const s = bundle.indexOf(a), e = bundle.indexOf(b, s);
  if (s < 0 || e < 0) fail('drift region markers not found: ' + a.slice(0, 60));
  return bundle.slice(s, e);
}
const hqWbRegion = regionBetween('/* ================= 总部管理 · 企业级组织运营系统', '/* ================= 供应链');
driftCoverage(hqWbRegion, modHq, 0.75, 'hq.js (kept twin span: dense-table secHQ)');
driftCoverage(hqWbRegion, modWb, 0.90, 'wb.js (kept twin span)');
const crossRegion = regionBetween('/* ================= 总部 · 8 大跨部门管理系统', '/* ================= 企业项目管理系统 v2')
  + regionBetween('function crossMeet(B) {', '/* ================= 审批引擎');
driftCoverage(crossRegion, modCross, 0.85, 'cross.js (kept twin span: projAll integration)');
const projRegion = regionBetween('/* ================= 企业项目管理系统 v2', 'function crossMeet(B) {');
driftCoverage(projRegion, modProj, 0.98, 'proj.js (kept twin span: APPR sync line)');
const apprRegion = regionBetween('/* ================= 审批引擎', '/* ---- map boot');
driftCoverage(apprRegion, modAppr, 0.98, 'appr.js (kept twin span)');
if (!bundle.includes('function secHQ(B, tab)')) fail('dense-table secHQ missing from bundle');

// ---------- 6. bundle 内补丁（契约 §5 + B/C 线接线） ----------
// P1. 500ms interval：删 SIM.tick（游戏 loop 经桥接驱动）、删扩张推进与 talentTick
// （日边界钩子由 A 线桥接层接管，桩阶段不推进）；只留 renderClock + refreshBottom
// + 地图时钟同步（经适配器 __v24SyncMapClock，读游戏时钟）。
{
const start = bundle.indexOf('setInterval(() => {');
const end = bundle.indexOf('}, 500);', start);
if (start < 0 || end < 0) fail('500ms interval not found');
const oldBlock = bundle.slice(start, end + '}, 500);'.length);
if (!oldBlock.includes('SIM.tick(0.5 * speed)') ||!oldBlock.includes('talentTick')) fail('500ms interval content unexpected; refusing to patch blindly');
// P10（2026-12-03 补）：顶栏现金牌 updateTopCounters() 只订阅 GAME money/stores 事件，
//    V24 观察者模式下无资金事件触发，#stCash 会一直停留在静态 HTML 原型值 ¥265,700；
//    故 500ms 轮询里顺带刷新一次（纯 UI 读数，不写状态；GAME_CASH 代理已指向 G.cash）。
const newBlock = `setInterval(() => {
renderClock();
refreshBottom();
if (typeof updateTopCounters === 'function') updateTopCounters();
if (window.__v24SyncMapClock) { try { __v24SyncMapClock();} catch (e) {}}
}, 500);`;
bundle = bundle.slice(0, start) + newBlock + bundle.slice(end + '}, 500);'.length);
log('patch P1+P10: 500ms interval -> renderClock + refreshBottom + updateTopCounters (SIM.tick removed)');
}
// P2. twin setSpeed：保留 twin 内部状态同步，速度写游戏（Bridge 优先，桩阶段走 window.RT）。
{
  const m = bundle.match(/function setSpeed\(s\) \{[\s\S]*?\n\}/);
  if (!m) fail('P2 setSpeed not found');
  const oldFn = m[0];
  const bridgeLines = ' '.repeat(2) + 'if (window.Bridge && typeof Bridge.setTwinSpeed === \'function\') { try { Bridge.setTwinSpeed(s); } catch (e) {} }\n'
    + ' '.repeat(2) + 'else if (window.__v24GameSpeed) { try { __v24GameSpeed(s); } catch (e) {} }';
  const newFn = oldFn.replace(/\n\}$/, '\n' + bridgeLines + '\n}');
  bundle = bundle.replace(oldFn, () => newFn);
  log('patch P2: setSpeed -> Bridge.setTwinSpeed (if present) else __v24GameSpeed (window.RT)');
}
// P3. ⏭ 按钮：SIM.tick(1440) 改调游戏 advanceDays(1, true)（Bridge 优先）。
{
const start = bundle.indexOf("btnStep').addEventListener('click'");
const endMark = '/* ---- professional management suite ---- */';
const end = bundle.indexOf(endMark, start);
if (start < 0 || end < 0) fail('btnStep handler not found');
const oldBlock = bundle.slice(start, end);
if (!oldBlock.includes('SIM.tick(1440)')) fail('btnStep handler content unexpected');
const newBlock = `btnStep').addEventListener('click', () => { if (window.Bridge && typeof Bridge.fastForwardOneDay === 'function') { try { Bridge.fastForwardOneDay();} catch (e) {}} else if (typeof advanceDays === 'function') { try { advanceDays(1, true);} catch (e) {}} else { gDay++; gMin = 7 * 60;} renderClock(); if (window.__v24SyncMapClock) { try { __v24SyncMapClock();} catch (e) {}}});
`;
bundle = bundle.slice(0, start) + newBlock + bundle.slice(end);
log('patch P3: btnStep -> Bridge.fastForwardOneDay (if present) else advanceDays(1, true)');
}
// P4. bootMap：原地自启 IIFE 改为懒加载 window.__v24BootMap（首次进入桌面模式时由适配器调用）。
// 不再 loadJs 地图库（游戏 ensureLoaded 已负责；本函数只按需补载）；CITYREAL.open 的
// stores 取全部真实门店名（__v24MyCities，同款 myCities 算法，按城市展平去重）；rev/score
// 用游戏 openCity 算法（rev = 店数 × 25，score 85）；默认城市固定广州（F2，契约 §2：
// twin 主场城市就是广州——壳的城市面板/chips/商圈卡片全是广州写死内容，按 myCities 首键
// （种子首店在上海）开地图会壳图不一致；cityreal 的 cityStores() 按城市关键字过滤当前
// 城市标记，城市切换器复用同一 cfg.stores，切到上海/北京时对应门店标记随之出现）；
// 时钟同步走游戏时钟；landmarks 仅在 importmap 已存在时 import（不自建 importmap）。
{
const start = bundle.indexOf('(async function bootMap()');
const end = bundle.indexOf('</script>', start); // bundle 内无 </script>，用文件尾兜底
const tail = bundle.indexOf('/* ---- map boot');
if (start < 0 || tail < 0) fail('bootMap not found');
const oldBoot = bundle.slice(start);
if (!oldBoot.includes("loadJs('vendor/pmtiles.js')") ||!oldBoot.includes("CITYREAL.open({ province: '广东省', city: '广州市'")) fail('bootMap content unexpected');
const newBoot = `window.__v24BootMap = async function () {
if (window.__v24MapBooted) return true;
try {
await window.__v24EnsureMapLibs();
var mc = (window.__v24MyCities? __v24MyCities(): {});
var allStores = [];
Object.keys(mc).forEach(function (k) { (mc[k].stores || []).forEach(function (n) { if (allStores.indexOf(n) < 0) allStores.push(n); }); });
var city = '广州市';
var prov = '广东省';
var stores = allStores;
if (!window.CITYREAL) return false;
if (!document.body.classList.contains('v24-desktop')) { if (window.__v24ResetMapBoot) { try { __v24ResetMapBoot(); } catch (e) {} } return false; }
CITYREAL.open({ province: prov, city: city, status: 'in', stores: stores, rev: stores.length * 25, score: 85});
try { document.body.classList.add('v24-twinmap'); } catch (e) {} // B2：标记 twin 地图开着（手机隐藏规则只在该类在时盖 #crFull，游戏手机地图不受影响）
if (window.__v24TrackMapMoves) { try { __v24TrackMapMoves(); } catch (e) {} }
if (window.__v24SyncMapClock) { try { __v24SyncMapClock();} catch (e) {}}
setTimeout(function () { if (window.CITYREAL) CITYREAL.flyTo(113.30, 23.175, 11.4, 52);}, 600); // 主场固定广州，必飞天河
try { if (document.querySelector('script[type="importmap"]')) { await import(window.__MAP_BASE__ + 'landmarks.js');}} catch (e) {}
window.__v24MapBooted = true;
return true;
} catch (e) { console.warn('v24 map boot failed', e); return false;}
};
`;
bundle = bundle.slice(0, start) + newBoot;
log('patch P4: bootMap -> lazy window.__v24BootMap (reuse-or-load libs, ALL real store names, Guangzhou home city, game rev/score)');
}
// P5. 系统设置页：版本号 V23 -> V24 + 界面模式三段切换（自动/桌面版/手机版）。
{
const oldVer = `<div class="kvR" style="margin-top:8px"><span>游戏版本</span><b>V23 · 真实地图版</b></div>`;
const newVer = `<div class="kvR" style="margin-top:8px"><span>游戏版本</span><b>V24 · 城市经营版</b></div>`;
// B3（F 线）：框架行「数字孪生指挥中心（专业版原型）」同样违规（系统构成词），与版本行一起改写。
bundle = replaceOnce(bundle, '<b>数字孪生指挥中心（专业版原型）</b>', '<b>城市总览 · 桌面版</b>', 'B3 framework line');
bundle = replaceOnce(bundle, oldVer, newVer, 'P5 version line');
const oldH4 = `B.innerHTML = '<div class="miniCard glass" style="max-width:640px"><h4>系统设置</h4>' +`;
const newH4 = `B.innerHTML = '<div class="miniCard glass" style="max-width:640px"><h4>系统设置</h4><div class="kvR" style="margin:10px 0"><span>🖥 界面模式</span><span id="v24ModeSeg"><button data-v24mode="auto" class="actBtn">自动</button> <button data-v24mode="desktop" class="actBtn">桌面版</button> <button data-v24mode="mobile" class="actBtn">手机版</button></span></div>' +`;
bundle = replaceOnce(bundle, oldH4, newH4, 'P5 mode segmented control');
const oldTgl = `B.querySelectorAll('.tgl').forEach(t => t.addEventListener('click', () => t.classList.toggle('on')));
}`;
const newTgl = `B.querySelectorAll('.tgl').forEach(t => t.addEventListener('click', () => t.classList.toggle('on'))); B.querySelectorAll('[data-v24mode]').forEach(function (b) { b.addEventListener('click', function () { if (window.__v24SetMode) __v24SetMode(b.dataset.v24mode);});}); if (window.__v24RefreshModeSeg) __v24RefreshModeSeg();
}`;
bundle = replaceOnce(bundle, oldTgl, newTgl, 'P5 mode wiring');
log('patch P5: secSettings version + mode segmented control');
}
// P6. 导出 twin 句柄供适配器 / 桥接 / 存档层使用（不包 IIFE，故顶层 const 本就是全局词法绑定；
// 这里再挂一份 window 引用，方便跨脚本与调试）。
bundle += `
/* ---- V24 导出（D 线）：twin 句柄挂 window，供适配器与 A/C 线接线 ---- */
window.__v24Twin = { GAME: GAME, SIM: SIM, version: 'v24-7', bridge: null, twinsave: 'ready'};
window.__v24TwinReady = true;
`;

// ---------- 6b. P&L / 成本中心改真实数（A 线 Bridge.plSummary） ----------
const P7A_BLOCK = `    const costs = (function () {
      try {
        if (typeof Bridge !== 'undefined' && Bridge && Bridge._installed && typeof Bridge.plSummary === 'function') {
          var ps = Bridge.plSummary();
          if (ps && typeof ps.rev === 'number' && ps.rev > 0) {
            var revW = ps.rev / 10000;
            var rows = [];
            (ps.rows || []).forEach(function (r) {
              if (r.label === '营业收入' || r.label === '净利润') return;
              var amt = Math.abs(r.amount) / 10000;
              var pct = +(amt / revW * 100).toFixed(1);
              rows.push([r.label, +amt.toFixed(1), pct, '—', pct >= 25 ? 'warn' : (pct >= 10 ? 'mid' : '')]);
            });
            return { rows: rows, bridged: true };
          }
        }
      } catch (e) {}
      return { rows: [['食材成本', 94.5, 33.0, '+1.8%', 'mid'], ['人力成本', 68.7, 24.0, '+0.9%', ''], ['租金物业', 37.2, 13.0, '持平', ''], ['水电燃气', 25.8, 9.0, '-1.2%', ''], ['营销推广', 17.2, 6.0, '+12.4%', 'warn'], ['平台佣金', 14.3, 5.0, '+3.1%', 'mid'], ['折旧摊销', 8.6, 3.0, '持平', ''], ['税费其他', 6.9, 2.4, '+0.4%', '']], bridged: false };
    })();
    B.innerHTML = '<div class="miniCard glass"><h4>成本中心 · 占营收比与同比</h4>' + costs.rows.map(c => '<div class="staffBar"><span class="sn" style="width:96px">' + c[0] + '</span><span class="bar2"><i style="width:' + (c[2] * 2.6) + '%"></i></span><span style="width:118px;text-align:right;color:#EAF2FB">¥' + c[1] + ' 万 · ' + c[2].toFixed(1) + '%</span><span style="width:64px;text-align:right" class="' + (c[3].startsWith('+') && c[4] ? 'up' : '') + '">' + c[3] + '</span><span style="width:74px;text-align:right"><span class="pill ' + c[4] + '">' + (c[4] === 'warn' ? '需关注' : c[4] === 'mid' ? '观察' : '健康') + '</span></span></div>').join('') +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">' + (costs.bridged ? '本月累计（30 天月结后清零）。' : '营销推广同比 +12.4% 主要来自抖音团购投放，ROI 3.8× 仍在健康区间；食材占比 33% 接近 34% 红线，猪肉涨价是主因。') + '</div></div>';
    return;
  }`;
const P7B_BLOCK = `  const pl = (function () {
    try {
      if (typeof Bridge !== 'undefined' && Bridge && Bridge._installed && typeof Bridge.plSummary === 'function') {
        var ps = Bridge.plSummary();
        if (ps && typeof ps.rev === 'number') {
          var revW = ps.rev / 10000;
          var pct = function (a) { return revW > 0 ? +((Math.abs(a) / revW) * 100).toFixed(1) : 0; };
          var rows = [];
          (ps.rows || []).forEach(function (r) {
            if (r.label === '净利润') return;
            rows.push([r.label, +(r.amount / 10000).toFixed(1), r.label === '营业收入' ? 100 : pct(r.amount), '—']);
          });
          var g = null;
          try { g = (typeof G !== 'undefined') ? G : null; } catch (e) {}
          return { rows: rows, rev: +revW.toFixed(1), profit: +(ps.profit / 10000).toFixed(1), margin: ps.margin, cash: g ? Math.round(g.cash || 0) : 0, bridged: true };
        }
      }
    } catch (e) {}
    return { rows: [['营业收入', 286.4, 100, '+12.6%'], ['食材成本', -94.5, 33.0, '+14.8%'], ['人力成本', -68.7, 24.0, '+11.2%'], ['租金物业', -37.2, 13.0, '+2.1%'], ['水电燃气', -25.8, 9.0, '+8.4%'], ['营销推广', -17.2, 6.0, '+31.0%'], ['平台佣金', -14.3, 5.0, '+15.6%'], ['折旧摊销', -8.6, 3.0, '+1.0%'], ['税费及其他', -6.9, 2.4, '+4.2%']], rev: 286.4, profit: 28.1, margin: 9.8, cash: 265700, bridged: false };
  })();
  B.innerHTML = '<div class="kpiRow">' + [['本月营收', '¥' + pl.rev.toFixed(1) + '<small> 万</small>', pl.bridged ? '本月累计' : '▲ +12.6%'], ['本月净利润', '¥' + pl.profit.toFixed(1) + '<small> 万</small>', pl.bridged ? '本月累计' : '▲ +9.4%'], ['净利润率', pl.margin.toFixed(1) + '<small> %</small>', '行业均值 8.1%'], ['现金余额', '¥' + pl.cash.toLocaleString(), pl.bridged ? '实时' : '可支撑 2.3 个月']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
    '<div class="miniCard glass"><h4>合并损益表 · 本月（万元）</h4><table class="pl"><tr><th>项目</th><th class="r">金额</th><th class="r">占营收</th><th class="r">环比</th></tr>' +
    pl.rows.map(r => '<tr><td>' + r[0] + '</td><td class="r" style="color:' + (r[1] < 0 ? '#FF9D9D' : '#7BC98F') + '">' + (r[1] > 0 ? '+' : '') + r[1].toFixed(1) + '</td><td class="r">' + (r[0] === '营业收入' ? '100%' : r[2].toFixed(1) + '%') + '</td><td class="r">' + r[3] + '</td></tr>').join('') +
    '<tr class="tot"><td>净利润</td><td class="r">' + (pl.profit >= 0 ? '+' : '') + pl.profit.toFixed(1) + '</td><td class="r">' + pl.margin.toFixed(1) + '%</td><td class="r">' + (pl.bridged ? '—' : '+9.4%') + '</td></tr></table></div>';`;
// P7a. 成本中心：Bridge.plSummary 真实成本行（未安装时回退原型硬编码）。
{
  const start = bundle.indexOf("    const costs = [['食材成本', 94.5");
  const endMark = "\n    return;\n  }";
  const end = bundle.indexOf(endMark, start);
  if (start < 0 || end < 0) fail('P7a costs block not found');
  bundle = bundle.slice(0, start) + P7A_BLOCK + bundle.slice(end + endMark.length);
  log('patch P7a: 成本中心 -> Bridge.plSummary (fallback: prototype constants)');
}
// P7b. 损益总览：同上（KPI 卡 + 合计行同步改真实数）。
{
  const start = bundle.indexOf("  const pl = [['营业收入', 286.4");
  const endMark = "</table></div>';";
  const end = bundle.indexOf(endMark, start);
  if (start < 0 || end < 0) fail('P7b pl block not found');
  bundle = bundle.slice(0, start) + P7B_BLOCK + bundle.slice(end + endMark.length);
  log('patch P7b: 损益总览 -> Bridge.plSummary (fallback: prototype constants)');
}
// P7c. 损益副标题天数：第 214 天（原型写死）→ 真实 G.day。
bundle = replaceOnce(bundle, "$('#sheetSub').textContent = '财务口径 · 本月（第 214 天）';", "$('#sheetSub').textContent = '财务口径 · 本月（第 ' + ((typeof G !== 'undefined' && G && G.day) || 214) + ' 天）';", 'P7c sheetSub day');
log('patch P7c: sheetSub day -> real G.day');

// P11. B3（F 线）：开店管线流程清单式副标题——删「流程：CEO 审批 → … → 正式营业。」
//    流程清单写法与禁令示例同类；只保留后半句游戏内影响说明。
bundle = replaceOnce(bundle, '流程：CEO 审批 → 市场分析 → 选址建设 → 预算审核 → 供应确认 → 招聘培训 → 开业验收 → 安全检查 → 正式营业。部门效率、在岗率、现金都会影响进度。', '部门效率、在岗率、现金都会影响进度。', 'P11 pipeline flow-list subtitle');
log('patch P11: pipeline subtitle -> impact sentence only (B3 flow-list removed)');
// P12（F2）：底栏三处「实时累计 · 广州 8 家」是原型写死数（种子只有 2 家广州店）。
// 改走 GAME_GZ_STORES 实时代理——与顶栏「本市 N 家」同一数据源（Bridge 按 G.stores live 算，
// E 线验收已核实顶栏为真）；城市名写广州：twin 主场城市固定广州（契约 §2，见 P4），
// 地图默认广州时即广州的计数。昨日结算那行只在有 lastSettle 时显示，不受影响。
if (bundle.split("'实时累计 · 广州 8 家'").length - 1 !== 3) fail('P12 bottom-bar hardcoded count != 3');
bundle = bundle.split("'实时累计 · 广州 8 家'").join("'实时累计 · 广州 ' + (typeof GAME_GZ_STORES !== 'undefined' ? GAME_GZ_STORES : 0) + ' 家'");
log('patch P12: bottom bar -> live GAME_GZ_STORES (was hardcoded 广州 8 家 ×3)');
// P13（F2）：toast 里出现 undefined 的根因——EVSTORE 是启动时快照：bundle 解析执行时
// G.stores 仍为空（defaultState stores: []，8 家种子店是开局后才由 createStoreObj 建出），
// 故 window.MOCK.stores 当时为 []，EVSTORE 恒为 []，EVSTORE[0] 为 undefined；首条 pushEvent
// 在 +20 秒触发，1/5 概率抽中该模板，把 "undefined 评分波动，差评关键词：出餐慢…" 推上 toast。
// Bridge 安装后 MOCK.stores 已是实时表，但 EVSTORE 这个快照永远不更新。修法：每次取数时
// 实时读 window.MOCK.stores（适配器 getter 读 G.stores；wireBIZ 后代理到 GAME.state.stores.list，
// 两路都是实时表），取不到名字时模板返回 null，pushEvent 直接跳过这条，不出事件。
bundle = replaceOnce(bundle, 'const EVSTORE = window.MOCK.stores.map(s => s.name);',
  'function evStoreNames() { try { var _l = (window.MOCK && window.MOCK.stores) || []; return _l.map(function (s) { return s && s.name; }).filter(Boolean); } catch (e) { return []; } }',
  'P13 evStoreNames live accessor');
bundle = replaceOnce(bundle, "  () => ({ ic: '⚠️', tx: EVSTORE[Math.random() * EVSTORE.length | 0] + ' 评分波动，差评关键词：出餐慢，建议立即诊断', sub: '门店异常 · 实时推送', fly: [113.325, 23.135, 13.8] }),",
  "  () => { var _names = evStoreNames(); if (!_names.length) return null; return { ic: '⚠️', tx: _names[Math.random() * _names.length | 0] + ' 评分波动，差评关键词：出餐慢，建议立即诊断', sub: '门店异常 · 实时推送', fly: [113.325, 23.135, 13.8] }; },",
  'P13 EV_TPL store template live + null');
bundle = replaceOnce(bundle, "function pushEvent() {\n  const e = EV_TPL[Math.random() * EV_TPL.length | 0]();",
  "function pushEvent() {\n  const e = EV_TPL[Math.random() * EV_TPL.length | 0]();\n  if (!e) return; // P13：无在营门店时不出这条事件，undefined 永不上界面",
  'P13 pushEvent null guard');
log('patch P13: EVSTORE snapshot -> live evStoreNames() + null-skip in pushEvent (undefined toast root cause)');
// P14（F2，顺带）：storeDetail(B, s) 在 BIZ.storesX 为空时会被 setTabs 以 s=undefined 调到，
// s.name 直接抛 TypeError（twin 只在开局后可见，正常流程走不到，但属于同一类“空表拼界面”
// 风险点）。加空守卫：无店时显示空态，不抛错、不拼 undefined。
bundle = replaceOnce(bundle, 'function storeDetail(B, s) {\n  curStore = s;',
  'function storeDetail(B, s) {\n  if (!s || !s.name) { B.innerHTML = \'<div class="miniCard glass"><h4>单店详情</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">暂无在营门店。</div></div>\'; return; }\n  curStore = s;',
  'P14 storeDetail empty guard');
log('patch P14: storeDetail guards undefined store (empty-state instead of TypeError)');
// P15（F3/B6）：门店经营排名卡片永久为空——#rankList 只在 bundle 解析期渲染一次（twin 938 行，
// 当时 MOCK.stores 为空 → innerHTML=""），之后桥接映射完成、跑几天产生真实营收后仍为空，
// refreshBottom 从不重渲染。修法：在 refreshBottom 末尾重渲染（它每 500ms 跑一次，P1 interval
// + 2000ms interval 双路调用）：取实时 MOCK.stores（桥接后为 GAME 映射表，revenue = 门店
// lastDay 当日结算值）按 revenue 取 Top3，真实店名 + 真实营收；无店时渲染空列表（自愈：
// 门店/营收一到，下一次 tick 即填上）。格式与原版一次渲染完全一致（皇冠色、▲ 百分比为原型
// 原有装饰，与原版同款，不另造新指标）。
// 另查清：twin.html:344 的 `#rankList .rankRow:nth-child(n+2){display:none}` 只在
// @media (max-width:960px) and (orientation:landscape) 内（窄屏横屏把底栏压成单行 chips 的
// 有意压缩，kpi3/todoRow 同款只留第 1 个），桌面 1440px 不受影响、原型桌面本就显示 Top3，
// 故该 CSS 是有意的、保留不动。
const P15_BLOCK = `  // P15（F3/B6）：排名重渲染——一次渲染时 MOCK.stores 为空，之后靠 refreshBottom 每 tick 补
  try {
    var _rk = document.getElementById('rankList');
    if (_rk) {
      var _stores = [];
      try { _stores = (window.MOCK && window.MOCK.stores) || []; } catch (e) { _stores = []; }
      var _top = _stores.filter(function (s) { return s && s.name; }).sort(function (a, b) { return (b.revenue || 0) - (a.revenue || 0); }).slice(0, 3);
      var _crowns = [['\\u265b', '#F5C86B'], ['\\u265b', '#C9D4E0'], ['\\u265b', '#D89A6A']];
      _rk.innerHTML = _top.map(function (s, i) { return '<div class="rankRow"><span class="rk" style="color:' + _crowns[i][1] + '">' + _crowns[i][0] + '</span><span class="rn">' + String(s.name).replace(/\\uff08.*?\\uff09/, '') + '</span><span class="rv2">' + fmt(s.revenue || 0) + '</span><span class="rd2">\\u25b2 ' + (12.6 - i * 2.3).toFixed(1) + '%</span></div>'; }).join('');
    }
  } catch (e) {}
`;
bundle = replaceOnce(bundle,
  "  setD(flowEl, '实时累计 · 广州 ' + (typeof GAME_GZ_STORES !== 'undefined' ? GAME_GZ_STORES : 0) + ' 家');\n}",
  "  setD(flowEl, '实时累计 · 广州 ' + (typeof GAME_GZ_STORES !== 'undefined' ? GAME_GZ_STORES : 0) + ' 家');\n" + P15_BLOCK + "}",
  'P15 rankList re-render in refreshBottom');
log('patch P15: refreshBottom re-renders #rankList Top3 from live MOCK.stores (B6)');
// 其它已排查的同类点（见汇报，不改）：①首页排行榜 top3 原是一次快照（F2 时只渲染空列表，
// F3 的 P15 已改为 refreshBottom 每 tick 重渲染，见上）；②firePlanToast 各调用点的 city/count/stage.name 均有定义或三元守卫；
// ③产出里 456 处 "undefined" 字面全是 typeof 守卫/注释，无界面拼接。
// 锚点全部用单行子串 + 出现次数定位，不依赖行首缩进；替换一律用 slice，
// 不用 String.replace（bundle 含 $' 模式，replace 会误解释）。
let game = gameSrc;
const SP = (n) => ' '.repeat(n);
function nthIndex(hay, needle, nth) {
  let idx = -1, from = 0;
  for (let k = 0; k <= nth; k++) { idx = hay.indexOf(needle, from); if (idx < 0) return -1; from = idx + needle.length; }
  return idx;
}
function countOcc(hay, needle) { let c = 0, from = 0, i; while ((i = hay.indexOf(needle, from)) >= 0) { c++; from = i + needle.length; } return c; }
function insertBeforeNth(hay, needle, nth, insert, what) {
  const idx = nthIndex(hay, needle, nth);
  if (idx < 0) fail(what + ': anchor not found');
  return hay.slice(0, idx) + insert + hay.slice(idx);
}
function insertAfterOnce(hay, needle, insert, what) {
  assertOnce(hay, needle, what);
  const idx = hay.indexOf(needle);
  return hay.slice(0, idx + needle.length) + insert + hay.slice(idx + needle.length);
}
const SYNC_LINE = "if (typeof twinSaveSync === 'function') twinSaveSync(G);";
const COMPACT_LINE = "if (typeof twinSaveCompact === 'function') twinSaveCompact(G, true);";
const SEED_LINE = "if (typeof twinSaveSeed === 'function') twinSaveSeed(G);";
const READ_LINES = (ind) => ind + "if (typeof twinMigrateBrand === 'function') twinMigrateBrand(G);\n" + ind + "if (typeof twinSaveRestore === 'function') twinSaveRestore(G);";
if (countOcc(game, 'G.saveVersion = SAVE_SCHEMA_VERSION;') !== 4) fail('H1/H2: saveVersion line count != 4');
// H1 saveGame 写前同步：第 2 次出现（第 1 次在 ensureAllAfterLoad）；
// H2 buildSavePayload 写前同步：第 4 次出现。
game = insertBeforeNth(game, 'G.saveVersion = SAVE_SCHEMA_VERSION;', 1, SYNC_LINE + '\n' + SP(2), 'H1 saveGame twinSaveSync');
game = insertBeforeNth(game, 'G.saveVersion = SAVE_SCHEMA_VERSION;', 3, SYNC_LINE + '\n' + SP(2), 'H2 buildSavePayload twinSaveSync');
// H3 saveGame 第二次 catch：游戏压缩之后、重试写盘之前
game = insertAfterOnce(game, 'compactSaveState(G, true);', '\n' + SP(10) + COMPACT_LINE, 'H3 saveGame twinSaveCompact');
// H4 writeSaveSlot catch：游戏压缩之后、重试写盘之前（注：payload 已深拷贝，
//    此处 twinSaveCompact(G) 只利好后续写盘，见汇报；按 C 线规格原文接线）
game = insertAfterOnce(game, 'compactSaveState(payload.data, true);', '\n' + SP(8) + COMPACT_LINE, 'H4 writeSaveSlot twinSaveCompact');
// H5–H8 读档钩子（顺序不可换：migrateBrand 在前，restore 在后；均在 migrate 之后、ensureAllAfterLoad 之前）
game = insertAfterOnce(game, 'G = migrateSaveData(lsRes.data);', '\n' + READ_LINES(SP(4)), 'H5 loadGame read hooks');
game = insertAfterOnce(game, 'G = migrateSaveData(idbRes.data);', '\n' + READ_LINES(SP(8)), 'H6 IDB mirror read hooks');
game = insertAfterOnce(game, 'G = migrateSaveData(JSON.parse(JSON.stringify(latest.rec.data)));', '\n' + READ_LINES(SP(8)), 'H7 btnTitleContinue read hooks');
game = insertAfterOnce(game, 'G = cloned;', '\n' + READ_LINES(SP(8)), 'H8 _safeRestoreFromData read hooks');
// H9 开局确认：addLog 创立行之后、saveGame() 之前种子（G.day=1）
{
  const ai = game.indexOf('addLog(' + '`' + '创立');
  if (ai < 0) fail('H9 anchor not found');
  const ei = game.indexOf(", 'info');", ai);
  if (ei < 0) fail('H9 end mark not found');
  const at = ei + ", 'info');".length;
  game = game.slice(0, at) + '\n' + SP(4) + SEED_LINE + game.slice(at);
}
log('game hooks applied: H1–H9 (save sync ×2, compact ×2, read ×4 sites, seed ×1)');

// ---------- 7b. 品牌改写（A 线 §1.5，构建时改 V23 源文件，不手改游戏文件） ----------
// 新档 brandName '行无疆'（19908 defaultState、29754 startupDraft）；子公司 sub_ck/sub_logi
// 名改按品牌生成；其余 '星火直营餐饮' 默认值与 '星火' 回退一并改 '行无疆'（占位文案与
// 自动生成名同理）。companyName 默认 '' 不动：未成立公司且为空时按 Bridge 规则不动
// （成立后游戏 UI 由 brandName 派生；旧档已成立公司为空时由 twinMigrateBrand/Bridge.migrateBrand 补）。
function sweepCount(hay, needle, repl, want, what) {
  const n = countOcc(hay, needle);
  if (n !== want) fail('brand sweep ' + what + ': found ' + n + '× (want ' + want + ')');
  return hay.split(needle).join(repl);
}
game = sweepCount(game, "name: '星火中央厨房科技有限公司'", "name: (G.brandName||'行无疆') + '中央厨房科技有限公司'", 1, 'sub_ck name');
game = sweepCount(game, "name: '星火冷链物流运输有限公司'", "name: (G.brandName||'行无疆') + '冷链物流运输有限公司'", 1, 'sub_logi name');
game = sweepCount(game, "'星火直营餐饮'", "'行无疆'", 8, 'brand default literal');
game = sweepCount(game, "'星火'", "'行无疆'", 8, 'brand fallback literal');
game = sweepCount(game, '>星火直营餐饮<', '>行无疆<', 1, 'hudBrandName static text');
game = sweepCount(game, '`星火新设子品牌', '`行无疆新设子品牌', 1, 'new-sub auto name');
game = sweepCount(game, '星火西南餐饮管理有限公司', '行无疆西南餐饮管理有限公司', 1, 'new-sub placeholder');
if (countOcc(game, '星火') !== 0) fail('brand sweep: residual 星火 in game source');
log('brand sweep: 21 × 星火 -> 行无疆 (game source); companyName default left \'\' per Bridge rule');
// ---------- 7d. N1（F 线）：V23 既有游戏内文案按禁令改写（构建期改产出，游戏源文件不动） ----------
// 「独立工作台」标题（营运/财务中心）与入职流程箭头清单是功能/流程清单式违规，改写为游戏内文案。
// 注意：总部财务中心在代码注释（FI_bridgeHtml 前的 UI 注释）与更新日志 <li>（历史记录）里的
// 同名出现不动——注释豁免、历史记录不动。
game = replaceOnce(game, '🏪 总部营运中心独立工作台</div>', '🏪 总部营运中心</div>', 'N1 ops title');
game = replaceOnce(game, '💰 总部财务中心独立工作台</div>', '💰 总部财务中心</div>', 'N1 finance title');
game = replaceOnce(game, '入职流程：电子劳动合同签订 → 发放工牌工装 → 岗前SOP培训 → 建档入职</div>', '新员工入职当天签合同、领工牌工装、完成岗前培训后正式建档。</div>', 'N1 onboarding subtitle');
log('N1: ops/finance titles + onboarding subtitle rewritten (ban: list-style subtitles)');
// P9. V23 潜伏 bug 修复（冒烟发现，阻塞 ⏭/日结）：simulateOneDay 里
//    `if (_lossRatioExp > 0.25 && hasHqFin)` 引用了从未定义的 hasHqFin；
//    同函数内 26856 行定义的是 hasHqFinance（27539 行正确使用，同分支的
//    hasHqHR 也是正确拼写）。亏损门店占比 >25% 时抛 ReferenceError，
//    advanceDays 中断、当天无法推进。改为 hasHqFinance（单标识符拼写修正）。
game = replaceOnce(game, 'if (_lossRatioExp > 0.25 && hasHqFin) {', 'if (_lossRatioExp > 0.25 && hasHqFinance) {', 'P9 hasHqFin typo');
log('P9: hasHqFin -> hasHqFinance (V23 latent typo in simulateOneDay, blocked day advance when >25% stores loss-making)');
// F4（v24-6）①：<title> 仍是 V23——游戏内设置页已显示 V24 · 城市经营版，标题须与之一致。
// 只换 <title> 这一处（replaceOnce 断言恰好 1 次）；产出里另 2 处 V23 是构建溯源注释
// （“游戏 index.html V23，HEAD df896aa”），是正确的历史记录，不动。
game = replaceOnce(game, '<title>直营餐饮帝国 · 真实连锁模拟经营（V23 · 地图优化版）</title>', '<title>直营餐饮帝国 · 真实连锁模拟经营（V24 · 城市经营版）</title>', 'F4 title V23 -> V24');
log('F4: <title> V23 · 地图优化版 -> V24 · 城市经营版');
// ---------- 7c. 游戏时钟钩子（A 线：Bridge.onGameMinutes 接在 stepMinute 里） ----------
game = insertAfterOnce(game, '  function stepMinute() {\n    rt.minute += 1;', '\n' + SP(4) + "if (typeof Bridge !== 'undefined' && Bridge && typeof Bridge.onGameMinutes === 'function') { try { Bridge.onGameMinutes(1); } catch (e) {} }", 'H10 stepMinute onGameMinutes');
log('game hook applied: H10 stepMinute -> Bridge.onGameMinutes(1)');
// 钩子计数校验（此处 game 仍是纯游戏源码 + H1–H10，无 twinsave/bridge 污染）。
if ((game.match(/twinSaveSync\(G\)/g) || []).length !== 2) fail('twinSaveSync(G) hook count != 2');
if ((game.match(/twinSaveCompact\(G, true\)/g) || []).length !== 2) fail('twinSaveCompact(G, true) hook count != 2');
if ((game.match(/twinMigrateBrand\(G\)/g) || []).length !== 4) fail('twinMigrateBrand(G) hook count != 4');
if ((game.match(/twinSaveRestore\(G\)/g) || []).length !== 4) fail('twinSaveRestore(G) hook count != 4');
if ((game.match(/twinSaveSeed\(G\)/g) || []).length !== 1) fail('twinSaveSeed(G) hook count != 1');

// ---------- 8. 适配器：前置桩（MOCK/地图/时钟/速度转接） ----------
const ADAPTER_PRE = `<script>
/* ================= V24 适配器 · 前置（D 线，Bridge 已交付） =================
 * 本脚本在 twin bundle 之前执行：提供 MOCK（twin 顶层代码解析期即读 window.MOCK）、
 * 地图按需加载、游戏时钟读取、速度转接。Bridge 安装后，时间/现金/门店/P&L 一律走
 * Bridge（GAME.state 代理 + refreshStores + plSummary）；本文件的 __v24MockStores
 * 与 __v24GameSpeed 只在桥接未安装时作回退。注意：游戏 G 是顶层 let，不挂 window，
 * window.G 恒为 undefined，一律用 gameG()（裸 G + typeof 守卫）读。 */
(function () {
  function base() {
    if (window.__MAP_BASE__) return window.__MAP_BASE__;
    var h = location.href.replace(/\\/versions\\/[^/]+\\/[^/]*$/, '/');
    return new URL('map-assets/', h).href;
  }
  // 游戏 G 是顶层 let（不挂 window）：window.G 恒为 undefined，须用裸 G + typeof 守卫读。
  function gameG() { try { return (typeof G !== 'undefined') ? G : null; } catch (e) { return null; } }
  window.__v24GameG = gameG;
  window.__v24Base = base;
  // myCities 同款算法复刻（游戏原函数是地图 IIFE 私有，无法直接调用）：
  // G.stores 按 cityId 查 CITIES 表得中文城市名（港澳不加“市”），返回 {城市: {province, stores[]}}。
  window.__v24MyCities = function () {
    var out = {};
    try {
      var stores = (gameG() || {}).stores || [];
      var gc = (typeof CITIES !== 'undefined') ? CITIES : []; // CITIES 是顶层 const，不挂 window
      stores.forEach(function (s) {
        var c = null;
        for (var i = 0; i < gc.length; i++) if (gc[i].id === s.cityId) { c = gc[i]; break; }
        if (!c) return;
        var real = (c.name === '香港' || c.name === '澳门') ? c.name : c.name + '市';
        if (!out[real]) out[real] = { province: c.province || '', stores: [] };
        out[real].stores.push(s.name);
      });
    } catch (e) {}
    return out;
  };
  // gameClock 同款读取：G.day + 当天分钟（G.rt.minute，07:00 开档 START_MIN=420）。
  window.__v24GameClock = function () {
    try {
      var day = (gameG() || {}).day || null;
      var rt = (gameG() || {}).rt || (window.RT && RT.state) || null;
      var minute = (rt && Number.isFinite(rt.minute)) ? rt.minute : null;
      if (minute == null) {
        var el = document.getElementById('rtClock') || document.getElementById('hcClock');
        if (el) { var m = /(\\d{1,2}):(\\d{2})/.exec(el.textContent || ''); if (m) minute = (+m[1]) * 60 + (+m[2]); }
      }
      if (day == null && minute == null) return null;
      return { day: day, minute: minute == null ? 420 : minute };
    } catch (e) { return null; }
  };
  var _lastMapSync = 0;
  window.__v24SyncMapClock = function () {
    try {
      if (!window.CITYREAL || !CITYREAL.syncClock) return;
      var now = performance.now();
      if (now - _lastMapSync < 900) return;
      _lastMapSync = now;
      var c = window.__v24GameClock();
      if (!c || c.day == null) return;
      CITYREAL.syncClock(c.day, (c.minute || 420) / 60);
    } catch (e) {}
  };
  // F 线：cityreal 的 moveend 监听里有个 1200ms 延时回调（mvT），无 map 空 guard，
  // close() 也不清它；若关地图时该回调待执行，就会在空 map 上调 getCenter() 报错。
  // 故记录最近一次 moveend，关地图时等地图静止 1300ms 以上再真正 close（见 closeTwinMap）。
  window.__v24LastMoveEnd = 0;
  window.__v24TrackMapMoves = function () {
    try {
      var mm = (window.CITYREAL && typeof CITYREAL._map === 'function') ? CITYREAL._map() : null;
      if (mm && mm !== window.__v24MoveEndMap && mm.on) {
        window.__v24MoveEndMap = mm;
        window.__v24LastMoveEnd = Date.now();
        mm.on('moveend', function () { window.__v24LastMoveEnd = Date.now(); });
      }
    } catch (e) {}
  };
  // 速度转接（回退）：游戏 setSpeed/pause 是 RT 闭包内函数，对外只暴露 window.RT；Bridge.setTwinSpeed 优先（见 bundle P2）。
  window.__v24GameSpeed = function (s) {
    try {
      if (window.RT && RT.setSpeed) { if (s === 0) RT.pause(); else RT.setSpeed(s); return; }
      var rt = (gameG() || {}).rt || null;
      if (!rt) return;
      if (s === 0) rt.running = false;
      else { rt.speed = s; rt.running = true; }
    } catch (e) {}
  };
  // 动态 vendor 加载（twin 静态引用已全部去掉，改走 BASE；twin 只在点击时用，无解析期依赖）。
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var ex = document.querySelector('script[src="' + src + '"]');
      if (ex) { if (ex.dataset.v24done) return res(); ex.addEventListener('load', function () { ex.dataset.v24done = '1'; res(); }); ex.addEventListener('error', rej); return; }
      var s = document.createElement('script'); s.src = src;
      s.onload = function () { s.dataset.v24done = '1'; res(); }; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function loadCss(href) {
    if (document.querySelector('link[href="' + href + '"]')) return Promise.resolve();
    return new Promise(function (res, rej) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href;
      l.onload = res; l.onerror = rej; document.head.appendChild(l);
    });
  }
  window.__v24VendorReady = (async function () {
    try {
      var B = base();
      await loadCss(B + 'vendor/tabulator.min.css');
      await loadScript(B + 'vendor/echarts.min.js');
      await loadScript(B + 'vendor/tabulator.min.js');
      await loadScript(B + 'china.js');
    } catch (e) { console.warn('v24 vendor load failed', e); }
  })();
  // 地图库按需加载：CITYREAL 已在（游戏地图开过）则直接复用；否则用 BASE 补载，
  // 以已存在的 script[src] 去重，绝不重复执行 cityreal.js。
  var _mapLoading = null;
  window.__v24EnsureMapLibs = function () {
    if (window.CITYREAL) return Promise.resolve(true);
    if (_mapLoading) return _mapLoading;
    _mapLoading = (async function () {
      var B = base();
      try { await loadCss(B + 'vendor/maplibre-gl.css'); } catch (e) {}
      try { await loadScript(B + 'vendor/pmtiles.js'); } catch (e) {}
      try { await loadScript(B + 'vendor/maplibre-gl.js'); } catch (e) {}
      try { await loadScript(B + 'cityreal.js'); } catch (e) {}
      var t0 = Date.now();
      while (!window.CITYREAL && Date.now() - t0 < 15000) await new Promise(function (r) { setTimeout(r, 100); });
      return !!window.CITYREAL;
    })();
    return _mapLoading;
  };
  // MOCK：twin 顶层代码在解析期读 window.MOCK.stores / MOCK.days。store.js 的 wireBIZ()
  // 会把 MOCK.stores 代理到 GAME.state.stores.list，Bridge.refreshStores() 维护该表；
  // 以下 __v24MockStores 映射（取 lastDay 结算值与现成字段，无编造）只在桥接未安装时
  // 由启动器的桩同步使用，安装后不再调用。
  function cityNameOf(s) {
    try { var cs = (typeof CITIES !== 'undefined') ? CITIES : []; for (var i = 0; i < cs.length; i++) if (cs[i].id === s.cityId) return cs[i].name; } catch (e) {}
    return '';
  }
  function zoneNameOf(s) {
    try { var zs = (typeof ZONES !== 'undefined') ? ZONES : []; for (var i = 0; i < zs.length; i++) if (zs[i].id === s.zoneId) return zs[i].name; } catch (e) {}
    return s.zoneId || '';
  }
  window.__v24MockStores = function () {
    try {
      var gs = (gameG() || {}).stores || [];
      return gs.filter(function (s) { return s && !s.closedForever; }).map(function (s) {
        var ld = s.lastDay || {};
        return { id: s.id, name: s.name, city: cityNameOf(s), zone: zoneNameOf(s),
          revenue: ld.revenue || 0, profit: ld.netProfit || 0, rating: s.rating || 0,
          staff: (s.employees || []).length, status: s.open ? '营业中' : '筹备中',
          lat: s.lat || 0, lng: s.lng || 0, kind: s.kind || '', area: s.area || 0, health: s.health || 0 };
      });
    } catch (e) { return []; }
  };
  window.MOCK = {
    get days() {
      var out = [];
      for (var i = 1; i <= 30; i++) out.push(i + '日');
      return out;
    },
    get stores() { return window.__v24MockStores(); }
  };
})();
</script>`;

// ---------- 9. 适配器：启动（模式切换 + 懒加载 + 读同步桩） ----------
const ADAPTER_BOOT = `<script>
/* ================= V24 适配器 · 启动（D 线） =================
 * 模式：matchMedia('(min-width: 961px)')，偏好存 localStorage 'dct_v24_mode'
 * （auto/desktop/mobile；与游戏现有 dct_* 键无冲突）。未开局（!G.started）时强制
 * 手机模式，保证创业流程可见；开局后按偏好/宽度生效。桌面首次进入时懒加载地图。
 * 读同步：Bridge 安装后由 Bridge.onGameMinutes（stepMinute 钩子）+ refreshStores 接管，
 * 本启动器的 500ms 桩同步只在桥接未安装时运行；现金/写穿/P&L 一律走 Bridge。
 * Bridge.install 在 G.started 后调一次（见 installBridge）。 */
(function () {
  var PREF_KEY = 'dct_v24_mode';
  var lastMode = null, mapBootTried = false, storesSig = '';
  function pref() { try { return localStorage.getItem(PREF_KEY) || 'auto'; } catch (e) { return 'auto'; } }
  function gameG() { try { return (typeof window.__v24GameG === 'function') ? window.__v24GameG() : null; } catch (e) { return null; } }
  function started() { try { var g = gameG(); return !!(g && g.started); } catch (e) { return false; } }
  function wide() { try { return window.matchMedia('(min-width: 961px)').matches; } catch (e) { return true; } }
  function effective() {
    if (!started()) return 'mobile';
    var p = pref();
    if (p === 'desktop') return 'desktop';
    if (p === 'mobile') return 'mobile';
    return wide() ? 'desktop' : 'mobile';
  }
  window.__v24SetMode = function (p) {
    if (p !== 'auto' && p !== 'desktop' && p !== 'mobile') return;
    try { localStorage.setItem(PREF_KEY, p); } catch (e) {}
    apply();
    if (window.__v24RefreshModeSeg) __v24RefreshModeSeg();
  };
  window.__v24RefreshModeSeg = function () {
    var p = pref();
    document.querySelectorAll('[data-v24mode]').forEach(function (b) { b.classList.toggle('on', b.dataset.v24mode === p); });
  };
  function apply() {
    var m = effective();
    document.body.classList.toggle('v24-desktop', m === 'desktop');
    document.body.classList.toggle('v24-mobile', m !== 'desktop');
    try { syncMapBtn(); } catch (e) {} // 每 500ms 同步一次地图开关标题（只在切换时同步会 stale：开地图是异步的、关地图是墙钟延时的）
    if (m === lastMode) return;
    var prev = lastMode; lastMode = m;
    if (m === 'desktop' && !mapBootTried) {
      mapBootTried = true;
      if (window.__v24BootMap) { try { __v24BootMap(); } catch (e) {} }
    }
    if (m !== 'desktop' && prev === 'desktop') closeTwinMap();
  }
  window.__v24ResetMapBoot = function () { mapBootTried = false; };
  // 切回手机时关 twin 地图（B2，F 线重写）：分两层——
  //  (a) 立即视觉隐藏：body 加 v24-maphidden（覆盖层 CSS 立即生效，不依赖 JS 定时器），
  //      同时 MODE_CSS 的 body.v24-mobile.v24-twinmap #crFull 也会隐藏（twin 地图开着时才有该类）；
  //  (b) 实际 CITYREAL.close() 走墙钟：地图 loaded() 即关，否则最迟 10 秒关。
  //      不能无条件立即关：cityreal 的 openCity 有个 5 秒后备 setup（setTimeout），地图未加载完
  //      就 close()（map=null）会让该后备在空 map 上调 addSource 而报 pageerror；10 秒 > 5 秒，
  //      后备届时已跑完；loaded() 在 PMTiles 流式加载下长期为 false，只作提前退出条件，绝不作关闭前置。
  //      另：cityreal 的 moveend 监听里有个 1200ms 延时回调（mvT），无 map 空 guard，close() 也不清它；
  //      若关地图时该回调待执行，就会在空 map 上调 getCenter() 报错。故真正 close 前还要等地图静止
  //      1300ms 以上（__v24TrackMapMoves 记录最近 moveend；15 秒绝对上限兜底）。
  //      旧版按 tick 计数（tries>=40 × 250ms），无头加载下 tick 实际每 ~1.2–1.5s 才到一次，关闭拖到 +49 秒。
  var mapCloseTimer = null;
  function closeTwinMap(fromButton) {
    try {
      if (!window.CITYREAL || typeof CITYREAL.close !== 'function') return;
      if (window.__v24TrackMapMoves) { try { __v24TrackMapMoves(); } catch (e) {} }
      document.body.classList.add('v24-maphidden');
      document.body.classList.remove('v24-twinmap');
      var m0 = null;
      try { m0 = (typeof CITYREAL._map === 'function') ? CITYREAL._map() : null; } catch (e) {}
      if (!m0) { try { CITYREAL.close(); } catch (e) {} document.body.classList.remove('v24-maphidden'); return; }
      if (mapCloseTimer) return; // 已在等上一轮关闭
      var t0 = Date.now();
      mapCloseTimer = setInterval(function () {
        var mm = null;
        try { mm = (typeof CITYREAL._map === 'function') ? CITYREAL._map() : null; } catch (e) {}
        if (!mm) { clearInterval(mapCloseTimer); mapCloseTimer = null; try { CITYREAL.close(); } catch (e) {} document.body.classList.remove('v24-maphidden'); return; }
        if (mm !== m0) { clearInterval(mapCloseTimer); mapCloseTimer = null; return; } // 已换新地图（用户重新打开），取消本次关闭
        if (!fromButton && effective() === 'desktop') { // 又切回桌面：取消关闭，恢复可见
          clearInterval(mapCloseTimer); mapCloseTimer = null;
          document.body.classList.remove('v24-maphidden');
          document.body.classList.add('v24-twinmap');
          return;
        }
        if ((mm.loaded && mm.loaded()) || (Date.now() - t0 >= 10000)) {
          var quiet = (Date.now() - (window.__v24LastMoveEnd || 0) >= 1300);
          if (!quiet && (Date.now() - t0 < 15000)) return; // 等 moveend 的 1200ms 回调先跑完（地图还活着时跑）
          clearInterval(mapCloseTimer); mapCloseTimer = null;
          try { CITYREAL.close(); } catch (e) {}
          document.body.classList.remove('v24-maphidden');
        }
      }, 250);
    } catch (e) {}
  }
  window.__v24ApplyMode = apply;
  // 游戏设置入口：存档弹窗里有字体调节（#fontScaleLabel），在其上方注入界面模式行。
  function injectGameModeRow() {
    try {
      var anchor = document.getElementById('fontScaleLabel');
      if (!anchor || document.getElementById('v24ModeRow')) return;
      var modalBody = document.getElementById('modalBody');
      if (!modalBody) return;
      var node = anchor;
      while (node && node.parentElement !== modalBody) node = node.parentElement;
      if (!node) return;
      var row = document.createElement('div');
      row.id = 'v24ModeRow';
      row.className = 'bg-slate-50 rounded-xl p-2.5 border border-slate-200 mt-2';
      row.innerHTML = '<div class="flex items-center justify-between"><span class="font-extrabold text-xs text-slate-900">🖥 界面模式</span><span class="text-[11px] font-bold text-slate-500">桌面版为城市总览</span></div>' +
        '<div class="grid grid-cols-3 gap-1.5 text-[11px] mt-1.5">' +
        ['auto|自动', 'desktop|桌面版', 'mobile|手机版'].map(function (kv) {
          var kvArr = kv.split('|');
          var on = pref() === kvArr[0];
          return '<button data-v24mode="' + kvArr[0] + '" class="tap-btn py-1.5 rounded-lg font-bold border ' + (on ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300') + '">' + kvArr[1] + '</button>';
        }).join('') + '</div>';
      row.querySelectorAll('[data-v24mode]').forEach(function (b) {
        b.addEventListener('click', function () { window.__v24SetMode(b.dataset.v24mode); setTimeout(injectGameModeRow, 0); });
      });
      modalBody.insertBefore(row, node);
    } catch (e) {}
  }
  try {
    var mo = new MutationObserver(function () { injectGameModeRow(); });
    mo.observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  var gear = document.getElementById('btnTwinSettings');
  if (gear) gear.addEventListener('click', function () { if (typeof openSheet === 'function') openSheet('settings', '系统设置'); });
  // B1：twin 关地图开关（#btnTwinMap，见 twinBody 顶栏）。关 → closeTwinMap(true) 安全关闭；
  // 开 → 清掉隐藏类、复位 boot 锁、重新 bootMap。标题随地图实际开关状态同步。
  var mapBtn = document.getElementById('btnTwinMap');
  function syncMapBtn() {
    try { if (mapBtn) mapBtn.title = document.querySelector('#crFull.on') ? '关闭地图' : '打开地图'; } catch (e) {}
  }
  window.__v24SyncMapBtn = syncMapBtn;
  if (mapBtn) mapBtn.addEventListener('click', function () {
    try {
      if (document.querySelector('#crFull.on')) { closeTwinMap(true); }
      else {
        document.body.classList.remove('v24-maphidden');
        if (window.__v24ResetMapBoot) __v24ResetMapBoot();
        window.__v24MapBooted = false;
        if (window.__v24BootMap) __v24BootMap();
      }
      setTimeout(syncMapBtn, 400);
    } catch (e) {}
  });
  try { window.matchMedia('(min-width: 961px)').addEventListener('change', apply); } catch (e) {}
  var bridgeTried = false;
  function installBridge() {
    if (bridgeTried || window.__v24BridgeInstalled) return;
    if (!started()) return;
    if (typeof Bridge === 'undefined' || !Bridge || typeof Bridge.install !== 'function') return;
    bridgeTried = true;
    try {
      var r = Bridge.install(__v24Twin.GAME, __v24Twin.SIM, {
        getG: function () { return gameG(); },
        getRt: function () { var g = gameG(); return (g && g.rt) || null; },
        CITIES: (typeof CITIES !== 'undefined') ? CITIES : [],
        ZONES: (typeof ZONES !== 'undefined') ? ZONES : [],
        createStoreObj: (typeof createStoreObj === 'function') ? createStoreObj : null,
        advanceDays: (typeof advanceDays === 'function') ? advanceDays : null,
        setSpeed: function (s) { if (window.RT && RT.setSpeed) { try { RT.setSpeed(s); } catch (e) {} } },
        pause: function () { if (window.RT && RT.pause) { try { RT.pause(); } catch (e) {} } },
        resume: function () { if (window.RT && RT.resume) { try { RT.resume(); } catch (e) {} } },
        borrowLoan: (typeof FI_bridgeLoan === 'function') ? FI_bridgeLoan : null,
        repayLoan: null
      });
      if (r && r.ok) {
        window.__v24BridgeInstalled = true;
        if (window.__v24Twin) __v24Twin.bridge = 'installed';
        try { if (typeof Bridge.migrateBrand === 'function') Bridge.migrateBrand(gameG()); } catch (e) {}
      } else { try { console.warn('[V24] Bridge.install failed', r); } catch (e) {} }
    } catch (e) { try { console.warn('[V24] Bridge.install error', e); } catch (e2) {} }
  }
  setInterval(function () {
    try {
      var _gg = gameG();
      if (_gg && _gg.started && window.__v24Twin && __v24Twin.GAME) {
        installBridge();
        if (!window.__v24BridgeInstalled) {
          var st = __v24Twin.GAME.state;
          if (st && st.time) {
            if (Number.isFinite(_gg.day)) st.time.day = _gg.day;
            var rt = _gg.rt || (window.RT && RT.state);
            if (rt && Number.isFinite(rt.minute)) st.time.min = rt.minute;
          }
          var gs = (_gg.stores || []).filter(function (s) { return s && !s.closedForever; });
          var sig = gs.map(function (s) { return s.id; }).join('|');
          if (sig !== storesSig) {
            storesSig = sig;
            var mapped = window.__v24MockStores ? __v24MockStores() : [];
            var L = st.stores.list;
            L.length = 0; mapped.forEach(function (s) { L.push(s); });
            st.stores.total = gs.length;
            st.stores.gz = mapped.filter(function (s) { return s.city === '广州'; }).length;
          }
        }
      }
    } catch (e) {}
    apply();
  }, 500);
  apply();
})();
</script>`;

// ---------- 9b. F 线覆盖层（B1/B2/B4）：放在所有游戏样式之后（tail，</body> 前） ----------
// 游戏 body 内联 <style>（#crFull{z-index:99990!important}、ui-v3-modern 的 input 背景 #fff !important）
// 在文档顺序上晚于 head 里的 twin CSS，同特异性同 !important 时后者胜；覆盖层用更高特异性 +
// !important 且在 tail 注入，逐项压回去。
// F3（B5，E2 裁决）：删掉下面曾有的 body.v24-desktop #center{pointer-events:auto} 这一行——
// 它让中央点命中 #center、地图拖拽/标记点选在桌面失效（E2 真鼠标实测：拖拽后中心不动、
// 信息卡打不开）。恢复原型 #center{pointer-events:none}（twin CSS 1228 行原样保留），
// #districts/#tradeCard 自带 pointer-events:auto，不受影响；中央点命中标准随之改为地图画布。
const V24_OVERRIDES_CSS = `/* V24 F 线覆盖层：B1 层叠 / B2 隐藏 / B4 表单（构建脚本生成，不手改） */
body.v24-desktop #crFull{z-index:1!important}
body.v24-mobile.v24-twinmap #crFull{display:none!important}
body.v24-maphidden #crFull{display:none!important}
body.v24-mobile #crBar{display:flex!important}
body.v24-desktop #twin input:not([type="range"]):not([type="checkbox"]):not([type="radio"]), body.v24-desktop #twin select, body.v24-desktop #twin textarea, body.v24-desktop #sheetWrap input:not([type="range"]):not([type="checkbox"]):not([type="radio"]), body.v24-desktop #sheetWrap select, body.v24-desktop #sheetWrap textarea, body.v24-desktop #evPanel input:not([type="range"]):not([type="checkbox"]):not([type="radio"]), body.v24-desktop #evPanel select, body.v24-desktop #evPanel textarea{background:rgba(18,40,68,.82)!important;color:#EAF2FB!important;border:1px solid var(--line)!important;color-scheme:dark}
body.v24-desktop #twin input::placeholder, body.v24-desktop #sheetWrap input::placeholder, body.v24-desktop #evPanel input::placeholder{color:rgba(234,242,251,.55)!important}
`;

// ---------- 10. 组装 ----------
if ((game.match(/<\/head>/g) || []).length !== 1) fail('game </head> count != 1');
if ((game.match(/<\/body>/g) || []).length !== 1) fail('game </body> count != 1');
const headInject = `<style id="v24-twin-css">\n${twinCssScoped}</style>\n<style id="v24-mode-css">\n${MODE_CSS}</style>\n`;
{
  const hi = game.indexOf('</head>');
  game = game.slice(0, hi) + headInject + game.slice(hi);
}

// P8. Bridge.bindTwin 员工域形状修正（A/C 接口不一致，冒烟实测发现）：
//    twinsave 存 G.twin.employees = {list, flows}，Bridge.bindTwin 按数组处理，
//    会把整个对象写进 GAME.state.employees.list，导致 EMP.filter 报错。
//    只改 bridge 侧 set 回调做解包，不动 twinsave 格式与 C 线测试。
const bridgeSrcPatched = replaceOnce(bridgeSrc,
  "adoptOrRestore('employees', function () { return st.employees.list; }, function (v) { st.employees.list = v; });",
  "adoptOrRestore('employees', function () { return st.employees.list; }, function (v) { st.employees.list = (v && typeof v === 'object' && Array.isArray(v.list)) ? v.list : v; });",
  'P8 bindTwin employees unwrap');
const BRIDGE_SCRIPT = `<script id="v24-bridge">
/* ================= V24 数据桥 · A 线 bridge.js 整文件拼入（含顶部常量 BRIDGE_*） ================= */
${bridgeSrcPatched.replace(/\n+$/, '\n')}</script>`;
const BUILD_MARKER = `<script>window.__v24Build = { version: 'v24-7', gameSha256: '${gameSha}', twinSha256: '${twinSha}', twinsaveSha256: '${twinsaveSha}', bridgeSha256: '${bridgeSha}' };</script>`;
// F5（v24-7）：data-src 方案——见 §3 twinBody 改写 + SKYLINE_SCRIPT（紧跟 twin body 注入，
// 解析期按当前路径设 src）。F4 结论仍成立（已有 src 再改写消不掉 404），但 data-src 使原始
// HTML 里根本没有会 404 的 src，扫描器无物可取；注入脚本在解析末尾执行、首屏前完成设 src。
// 不用 data URI（胀大单文件、两张图重复内联），不为归档副本另造文件。

// F5（v24-7）：skyline 设 src 脚本——紧跟 twin body、解析期执行。没有 src 就不会提前取图，
// 故放在 body 末尾也无妨（F4 的教训只针对“已有 src 再改写”）；脚本在解析末尾执行时再设 src，
// 首屏前完成。根目录下 data-src 原值即正确相对路径；归档副本 /versions/<dir>/ 下把
// /versions/<dir>/ 这一段去掉、拼出仓库根绝对路径（含 Pages 子路径前缀，如
// /canyin-zhiying-diguo/map-assets/skyline.jpg）。
const SKYLINE_SCRIPT = `<script id="v24-skyline-src">
/* F5 (v24-7): skyline images get their src here, at parse time, from data-src.
 * The raw HTML carries no src that could 404, so the preload scanner fetches nothing. */
(function () {
  var p = location.pathname;
  var root = p.replace(/\\/versions\\/[^/]+\\/[^/]*$/, '/');
  var base = (root === p) ? '' : root;
  document.querySelectorAll('img[data-src*="skyline"]').forEach(function (im) {
    var ds = im.getAttribute('data-src');
    if (ds) im.src = base + ds;
  });
})();
</script>`;

const tailInject = `<!-- ================= V24 twin 接入（D 线构建脚本生成，不手改） ================= -->
${twinBody}
${SKYLINE_SCRIPT}
<style id="v24-overrides-css">
${V24_OVERRIDES_CSS}</style>
${ADAPTER_PRE}
<script id="v24-twin-bundle">
${bundle}
</script>
<script id="v24-twinsave">
/* ================= V24 存档接线 · G.twin（C 线 twinsave.js 整文件拼入） ================= */
${twinsaveSrc.replace(/\n+$/, '\n')}
</script>
${BRIDGE_SCRIPT}
${ADAPTER_BOOT}
${BUILD_MARKER}
`;
{
  const bi = game.indexOf('</body>');
  game = game.slice(0, bi) + tailInject + game.slice(bi);
}

// ---------- 11. 产物校验 ----------
function mustContain(s, what) { if (!game.includes(s)) fail('output missing: ' + what); }
function mustNotContain(s, what) { if (game.includes(s)) fail('output must not contain: ' + what); }
mustContain('id="twin"', '#twin shell');
mustContain('id="v24-twin-bundle"', 'twin bundle');
mustContain('twinSaveSync', 'twinsave sync fn');
mustContain('twinSaveRestore', 'twinsave restore fn');
mustContain('twinSaveSeed', 'twinsave seed fn');
mustContain('__v24BootMap', 'lazy map boot');
mustContain('v24-desktop', 'mode classes');
mustContain('dct_v24_mode', 'mode pref key');
mustNotContain('SIM.tick(0.5 * speed)', 'removed SIM.tick in 500ms interval');
if ((game.match(/SIM\.tick\(1440\)/g) || []).length !== 2) fail('SIM.tick(1440) count != 2 (want only the 2 bridge.js comments saying never to call it)');
mustNotContain('SIM.tick(1440); SIM.speed = _sp', 'twin btnStep must not call SIM.tick(1440)');
mustNotContain("loadJs('vendor/pmtiles.js')", 'removed twin loadJs map libs');
mustNotContain('<script src="vendor/', 'removed twin static vendor refs');
mustNotContain('<script src="data.js">', 'data.js must not be spliced');
if ((game.match(/const GAME =/g) || []).length !== 1) fail('const GAME count != 1');
// （钩子计数在 §7 末尾校验：彼时 game 还是纯游戏源码+钩子，未拼入 twinsave/bridge，
// 其定义行与注释里的同名调用串不会污染计数。）
mustContain('id="v24-bridge"', 'bridge script');
mustContain('var Bridge = {', 'bridge object');
if ((game.match(/Bridge\.onGameMinutes\(1\)/g) || []).length !== 1) fail('stepMinute onGameMinutes hook count != 1');
if ((game.match(/brandName: '行无疆'/g) || []).length !== 2) fail("brandName '行无疆' count != 2 (want defaultState + startupDraft)");
mustContain("(G.brandName||'行无疆') + '中央厨房科技有限公司'", 'sub_ck brand-derived name');
mustContain("(G.brandName||'行无疆') + '冷链物流运输有限公司'", 'sub_logi brand-derived name');
mustContain("companyName: ''", 'companyName default untouched (not founded + empty)');
if ((game.match(/星火/g) || []).length !== 18) fail('residual 星火 count != 18 (want 3 bridge + 15 twinsave code only)');
// F 线 v24-3 断言：B1/B2/B3/B4/N1 修复必须真实落在产出里。
mustContain('body.v24-desktop #crFull{z-index:1!important}', 'B1 z-index demotion override');
mustNotContain('body.v24-desktop #center{pointer-events:auto}', 'B5: center pointer-events:auto override removed (E2 verdict)');
mustContain('#center { grid-area: center; position: relative; pointer-events: none; }', 'B5: prototype #center pointer-events:none restored');
mustContain('id="btnTwinMap"', 'B1 twin close-map button');
mustContain('body.v24-mobile.v24-twinmap #crFull{display:none!important}', 'B2 mobile hide (twinmap-conditioned)');
mustContain('Date.now() - t0 >= 10000', 'B2 wall-clock close cap');
mustContain('v24-maphidden', 'B2 immediate visual hide class');
mustContain('id="v24-overrides-css"', 'B4 form override style block');
mustNotContain('指挥中心', 'B3: no 指挥中心 in output');
mustNotContain('流程：CEO 审批 → 市场分析', 'B3: pipeline flow-list subtitle removed');
if (countOcc(game, '总部营运中心独立工作台') !== 0) fail('N1: ops title 独立工作台 still present');
if (countOcc(game, '总部财务中心独立工作台') !== 2) fail('N1: finance-title count != 2 (want only the code comment + CHANGELOG history entry)');
if (countOcc(game, '入职流程：') !== 0) fail('N1: onboarding flow-list subtitle still present');
// F2（v24-4）断言：地图默认广州 / 底栏实数 / undefined toast 修复必须真实落在产出里。
mustContain("var city = '广州市';", 'F2: map home city fixed to Guangzhou');
mustNotContain('var city = keys.length? keys[0]', 'F2: myCities-first-key default removed');
mustContain('allStores', 'F2: all real store names passed to CITYREAL.open');
mustContain("'实时累计 · 广州 ' + (typeof GAME_GZ_STORES", 'F2: bottom bar reads live GAME_GZ_STORES');
mustNotContain("'实时累计 · 广州 8 家'", 'F2: hardcoded bottom-bar count removed');
mustContain('function evStoreNames()', 'F2: live store-name accessor (EVSTORE snapshot removed)');
mustNotContain('const EVSTORE = window.MOCK.stores.map', 'F2: EVSTORE snapshot removed');
mustContain('if (!_names.length) return null;', 'F2: EV_TPL returns null with no stores');
mustContain('if (!e) return; // P13', 'F2: pushEvent skips null events');
mustContain('if (!s || !s.name)', 'F2: storeDetail empty guard');
// F4（v24-6）断言：<title> 与 V24 · 城市经营版一致、旧标题消失、溯源注释保留、skyline 恰好 2 处。
mustContain('<title>直营餐饮帝国 · 真实连锁模拟经营（V24 · 城市经营版）</title>', 'F4: <title> is V24 · 城市经营版');
mustNotContain('V23 · 地图优化版', 'F4: old V23 title removed');
if (countOcc(game, 'V23，HEAD df896aa') !== 2) fail('F4: provenance comments count != 2 (want the 2 "V23，HEAD df896aa" history notes untouched)');
// F5（v24-7）断言：data-src skyline 恰好 2 处；注入脚本恰好 1 处；产出中不再残留会 404 的 src。
if (countOcc(game, 'data-src="map-assets/skyline.jpg"') !== 2) fail('F5: data-src skyline count != 2');
if (countOcc(game, ' src="map-assets/skyline.jpg"') !== 0) fail('F5: residual src="map-assets/skyline.jpg" in output (would 404 from archive copy)');
if (countOcc(game, 'id="v24-skyline-src"') !== 1) fail('F5: skyline src script count != 1');
mustContain("replace(/\\/versions\\/[^/]+\\/[^/]*$/, '/')", 'F5: archive path computation in skyline script');
// F4 ② 结论（2026-12-03 实测）仍成立：body 末尾“已有 src 再改写”不可行——浏览器在解析到 <img>
// 时即已按相对路径发出请求（预加载扫描器/解析期取图先于任何位于 img 之后的脚本执行），改写只能
// 修显示、消不掉 /versions/v24/map-assets/skyline.jpg 的那次 404。F5 改用 data-src：原始
// HTML 里根本没有会 404 的 src，扫描器无物可取；注入脚本在解析末尾按当前路径设 src（见 §3
// 与 SKYLINE_SCRIPT），归档副本 404 由此消除，不用 data URI、不另造第二个文件。
// F3（v24-5）断言：B5 中央点恢复地图画布命中（见上 mustNotContain #center auto +
// 原型 pointer-events:none），B6 排名在 refreshBottom 里重渲染。
mustContain('_rk.innerHTML = _top.map', 'B6: rankList re-rendered in refreshBottom (Top3 from live MOCK.stores)');
mustContain('P15（F3/B6）', 'B6: P15 patch marker in bundle');
// 文案禁令 grep（AGENTS.md）：只扫 twin 可见 HTML（body 片段），命中只告警，由 E 线逐条复查。
const BANNED = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM', '由员工属性', '由员工行为与真实业务触发', '模型口径', '内部模型', '指挥中心', '工作台皮肤'];
const bannedHits = BANNED.filter((w) => twinBody.includes(w));
if (bannedHits.length) log('WARN banned-phrase grep on twin body HTML: ' + bannedHits.join(', ') + ' (E-line to review line by line; "指挥中心" is the known V24-mode/version wording, see report)');
// 输入源文件未被改写
if (sha256(fs.readFileSync(GAME_PATH, 'utf8')) !== gameSha) fail('game source was modified during build!');
if (sha256(fs.readFileSync(TWIN_PATH, 'utf8')) !== twinSha) fail('twin source was modified during build!');

const outPath = path.join(OUT_DIR, 'v24-index.html');
fs.writeFileSync(outPath, game, 'utf8');
const outSha = sha256(game);
const manifest = {
  version: 'v24-7', builtWith: 'build-v24.mjs',
  gameSha256: gameSha, twinSha256: twinSha, twinsaveSha256: twinsaveSha, bridgeSha256: bridgeSha,
  modules: moduleHashes,
  bridge: 'spliced (bridge.js ' + Buffer.byteLength(bridgeSrc, 'utf8') + 'B, sha ' + bridgeSha.slice(0, 12) + ')',
  output: { path: 'build-out/v24-index.html', bytes: Buffer.byteLength(game, 'utf8'), sha256: outSha },
  hooks: ['H1 saveGame sync', 'H2 buildSavePayload sync', 'H3 saveGame compact', 'H4 writeSaveSlot compact',
    'H5 loadGame read', 'H6 IDB mirror read', 'H7 btnTitleContinue read', 'H8 _safeRestoreFromData read', 'H9 btnLaunchStartup seed', 'H10 stepMinute onGameMinutes'],
  cssScoped: cssStats,
  notes: [
    'hq/wb/cross/proj/appr kept as twin spans (twin-side integration fixes newer than sandbox sources); store/expand/talent/life spliced fresh (0-diff); sim.js spliced fresh (sandbox newer, see driftNotes).',
    ...driftNotes,
    'Bridge installed: Bridge.install(GAME, SIM, ctx) once after G.started; SIM.v24 observer mode (settleDay/addCash disabled, time by game clock); onGameMinutes hooked in stepMinute; P&L/cost-center read Bridge.plSummary (fallback: prototype constants).',
    'P8 bridge patch (smoke-found A/C shape mismatch): twinsave stores G.twin.employees as {list, flows} but bindTwin treated it as the array and overwrote state.employees.list with the object (EMP.filter broke); build-time patch unwraps .list in the set callback. twinsave format untouched.',
    'P9 V23 latent bug (smoke-found): simulateOneDay referenced undefined hasHqFin (typo of hasHqFinance defined in the same function); when >25% of open stores lost money, day advance threw ReferenceError and the day never advanced. Build-time one-identifier fix; game source untouched.',
    'P10 top cash card (smoke-found): updateTopCounters() only ran on GAME money/stores events, which never fire in V24 observer mode, so #stCash stayed at the static prototype ¥265,700; the 500ms interval now also calls updateTopCounters() (pure UI read; GAME_CASH proxy already points at G.cash).',
    'Brand sweep: 21 xinghuo occurrences in game source rewritten to 行无疆 (defaults, fallbacks, sub names, placeholders); companyName default left empty (not founded + empty, per Bridge rule); output residual xinghuo = 18, all inside bridge/twinsave code (migration logic + comments).',
    'Adapter window.G bug fixed: game G is top-level let (window.G undefined); adapter reads bare G via gameG() (typeof guard).',
    'skyline.jpg: twin body 2 × assets/skyline.jpg rewritten to map-assets/skyline.jpg (same as vendor refs -> map-assets/vendor/); file copied from prototype assets/ into game repo map-assets/skyline.jpg; build-out/assets/ scaffold copy no longer needed.',
    'F-line v24-3 (B1): #crFull z-index cascade fixed — game body <style> #crFull{z-index:99990!important} beat twin head CSS #crFull{z-index:1!important} (same specificity, later wins); tail override body.v24-desktop #crFull{z-index:1!important} (higher specificity, after all game styles) demotes the map under #twin (z 600). Twin top bar gains #btnTwinMap toggle (close via safe closeTwinMap, reopen via __v24BootMap); #crBar stays hidden on desktop (under #top anyway) but is restored on mobile (body.v24-mobile #crBar{display:flex!important}) so the game map keeps its exit button. (F3/B5: the v24-3 #center{pointer-events:auto} override that made the center hit-test twin is REMOVED in v24-5 — E2 real-mouse verdict: it disabled map drag/pin-click on desktop; prototype #center{pointer-events:none} restored, center hit-test now expects the map canvas.)',
    'F-line v24-3 (B2): #crFull added to the mobile hide rule, conditioned on body.v24-twinmap (set in __v24BootMap after CITYREAL.open, removed by closeTwinMap) — an unconditional hide would also hide the game\'s own map on mobile, which §3 requires to work. closeTwinMap rewritten from tick counting (tries>=40 × 250ms, ~49s headless) to wall clock (Date.now(), 10s cap); loaded() is only an early-exit, never a precondition (false for a long time under PMTiles streaming). Immediate visual hide via body.v24-maphidden + MODE_CSS rule; actual CITYREAL.close() waits for loaded() or 10s so cityreal\'s 5s fallback setup() never runs on a null map (would throw addSource pageerror). Generation guard cancels the close if the user reopened a new map. Moveend quiet-wait (added after a real pageerror in re-verification: cityreal\'s moveend listener schedules an unguarded 1200ms callback that calls map.getCenter(), and close() never clears it — closing inside that window throws on the null map; the adapter now records the last moveend via __v24TrackMapMoves and only closes after 1300ms of stillness, 15s absolute cap).',
    'F-line v24-3 (B3): removed 指挥中心 from secSettings version + framework lines (V24 · 城市经营版 / 城市总览 · 桌面版) and from the game settings mode row (桌面版为城市总览); removed the pipeline flow-list subtitle, keeping only the in-world impact sentence. Architecture terms remain only in code comments (exempt).',
    'F-line v24-3 (B4): root cause — game ui-v3-modern body <style> sets input/select{ background:#ffffff !important }, beating twin .formGrid dark rules (no !important); twin light text #EAF2FB on white bg was unreadable. Tail override forces dark bg + light text + color-scheme:dark on all twin form controls (#twin/#sheetWrap/#evPanel, higher specificity + !important, after all game styles).',
    'F-line v24-3 (N1): V23 pre-existing game copy rewritten per ban — ops/finance center titles drop 独立工作台, onboarding subtitle drops the arrow-chain (rewritten as one in-world sentence). The finance-center name in a code comment and in the CHANGELOG <li> (history) is intentionally untouched.',
    'F2-line v24-4 (map home city): __v24BootMap no longer defaults to myCities() first key (seed first store is in Shanghai, shell city panel/chips/trade card are all Guangzhou) — home city is now fixed 广州市 (contract §2 revised: twin home city Guangzhou); CITYREAL.open receives ALL real store names (flattened from __v24MyCities, deduped) so cityreal cityStores() filters the current city pins and the city switcher reusing the same cfg.stores shows the other cities\' markers when switched; rev keeps the game openCity algorithm (stores.length × 25, per-store monthly revenue stays ¥25万).',
    'F2-line v24-4 (bottom bar): refreshBottom()\'s three hardcoded "实时累计 · 广州 8 家" labels now read live GAME_GZ_STORES (same proxy as the top bar "本市 N 家", Bridge-computed from G.stores; seed has 2 Guangzhou stores, so it now reads 广州 2 家).',
    'F2-line v24-4 (undefined toast): root cause — EVSTORE was a load-time snapshot of window.MOCK.stores, but at bundle parse time G.stores is still [] (defaultState stores: [], the 8 seed stores are only created at startup), so EVSTORE was permanently []; EVSTORE[0] is undefined and the first pushEvent (+20s) had a 1-in-5 chance of pushing "undefined 评分波动，差评关键词：出餐慢…" to the toast. Fix: EV_TPL\'s store template now calls live evStoreNames() (reads window.MOCK.stores each time — adapter getter reads G.stores, post-wireBIZ proxied to GAME.state.stores.list) and returns null when there are no stores; pushEvent() skips null events, so undefined can never reach the UI. storeDetail() also gained an empty-store guard (same class of risk: setTabs could call it with undefined when BIZ.storesX is empty). Checked and left unchanged (F2 time; homepage top3 snapshot later fixed by F3 P15, see below) and all firePlanToast callers (values defined or ternary-guarded); the 456 "undefined" literals in the output are all typeof guards/comments, not UI splices.',
    'F3-line v24-5 (B5, E2 verdict): removed the v24-3 tail override body.v24-desktop #center{pointer-events:auto} from V24_OVERRIDES_CSS (build script only; P9 hasHqFin fix untouched). Prototype #center{pointer-events:none} (twin.css, scoped verbatim) is now the effective rule, so desktop map drag and store-pin click work again; #districts/#tradeCard keep their own pointer-events:auto. Hit-test expectation changed with it: the center point (720,450) must now hit the map canvas (.maplibregl-canvas inside #crFull/#crMap); the other four points must still hit twin elements. v24-smoke.mjs and v24-accept.mjs updated to that expectation (elAt now also reports the canvas class).',
    'F3-line v24-5 (B6): #rankList was rendered exactly once at bundle parse time (twin 938), when MOCK.stores was still empty, so innerHTML stayed "" forever even after Bridge mapping and real revenue appeared. Fix (P15, build-time patch in refreshBottom, which runs every 500ms): re-render Top3 from live window.MOCK.stores sorted by revenue (real store names + real lastDay revenue via fmt). Verified: the twin.html:344 rule #rankList .rankRow:nth-child(n+2){display:none} lives ONLY inside @media (max-width:960px) and (orientation:landscape) — a deliberate narrow-landscape single-row compaction (kpi3/todoRow do the same); desktop 1440px shows all 3 rows in the prototype, so the CSS is intentional and untouched.',
    'F4-line v24-6 (title): <title> was still V23 · 地图优化版 while the in-game settings page already showed V24 · 城市经营版; build-time replaceOnce (exactly 1×) to V24 · 城市经营版. The 2 "V23，HEAD df896aa" provenance comments are untouched history.',
    'F4-line v24-6 (skyline 404 — PRESCRIBED FIX PROVEN INFEASIBLE, reverted per task fallback): the 2 <img src="map-assets/skyline.jpg"> (twin city panel) resolve to /versions/v24/map-assets/skyline.jpg from the archive copy. The prescribed parse-time tail rewrite was implemented and tested: it DID fix display (archive DOM src rewritten to /map-assets/skyline.jpg, both naturalWidth 2022) but did NOT eliminate the failed request — the browser issues the image request while parsing, before any script placed after the img tags executes (preload scanner / parser-initiated fetch), so the 404 for /versions/v24/map-assets/skyline.jpg still logged once and the extended final check still failed on failed-requests. Per the task fallback instruction the rewrite was reverted (no script injected, no second file; one build output still serves both locations) and the archive 404 remained as-is in v24-6. Superseded in v24-7 (F5): candidate (a) adopted — data-src + parse-time src assignment (see next note). No script placement after the img tags can prevent the scanner request.',
    'F5-line v24-7 (skyline 404 — FIXED via data-src): build rewrites the 2 <img src="assets/skyline.jpg"> to data-src="map-assets/skyline.jpg" (raw HTML has no src, so the preload scanner fetches nothing — F4 proved post-hoc src rewriting cannot prevent the parser-initiated request). A small parse-time script (id v24-skyline-src, injected immediately after the twin body, before the bundle) sets src per image: at the repo root the data-src value is used as-is; under /versions/<dir>/ the /versions/<dir>/ segment is stripped via location.pathname.replace(/\\/versions\\/[^/]+\\/[^/]*$/, \'/\') and prepended, giving the repo-root absolute path (including a Pages subpath prefix). One build output serves both locations; no data URI (would bloat the 6.1MB file and duplicate the image) and no second file. Build asserts: data-src skyline exactly 2, injected script exactly 1, no residual src="map-assets/skyline.jpg" in the output.',
    'F3-line v24-5 (.coords probe): E2 probe 1 saw one "Cannot read properties of undefined (reading \'coords\')" pageerror, probe 2 + full suites (40/40 + 44/44) zero repro. Audit: every .coords read in game-repo/map-assets/cityreal.js is guarded or structurally safe — hiBus/hiMetro longest guarded by ternary, buildGraph/makeRoute/congestionSegs read segLen objects only, makeRoute guards empty segments, station-click lines entries always carry coords, stepRiders routes are null-checked at push. The only other .coords reads in the output are inside the V23-vendored Leaflet copy (tile/geolocation internals, untouched). No reachable unguarded read found; NOT hard-patched, left for E-line re-verification.',
  ],
};
fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
log(`WROTE ${outPath} (${manifest.output.bytes} bytes, sha ${outSha.slice(0, 12)})`);
log(`WROTE ${MANIFEST_PATH}`);
log('done. Next: node v24-smoke.mjs (smoke) — E-line acceptance after that.');
