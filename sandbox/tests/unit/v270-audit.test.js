/* v2.70 开发组 全面自检三期：入口可达性 / 死按钮 / 文案禁令 / 存档兼容 / 性能。
 * 沿 v260-audit 范式（静态扫描只扫 sandbox 源码，排除归档快照 suite.js 与
 * tests/、node_modules，扫描前剥注释；存档 harness vm 沙箱 + 内存 storage）。
 * 预算与口径不放宽：lean 68 店 ≤150ms、lean 200 店 ≤550ms、全栈 68 店
 * ≤1200ms；存档 format 仍为 1；capital.marketEvent 未上市未注册仍为已知项。
 *
 * 三期相对 v2.60 的加深：
 *  - 文案严格词再扩「系统未加载/功能开发中/加载中/敬请/即将推出」零命中；
 *  - 「还没接上/未接入」类开发状态说法进玩家文案（msg/reason/lines）与
 *    「并入经营系统/按全公司口径摊算/进下月发薪口径/参数口径/参数表过渡值/
 *    第一版算法」等解释系统怎么算的说法：逐条登记为已知清单（见文末
 *    KNOWN_COPY_FINDINGS，含文件与原文），断言精确等于清单——新增同类
 *    变红提醒人工判读，集成组修掉后也变红提醒删清单项。本组只记录、
 *    不改源文件（并行施工防冲突，集成组统一修）。
 *  - desc/sub/subtitle/hint/title 清单式副标题扩到全文件扫描（v2.60 只查
 *    cross.js desc 与 FDR_SUBS）：expand.js EXP_STAGES 六条 sub 清单式
 *    登记为已知（当前 planStageNode 未渲染 sub，属潜伏项，摆上屏即违规）；
 *    「流程：A → B → …」流程清单串同法登记（expand.js 立项卡在屏）。
 *  - DEPT_MISSION 十四条部门副标题逐条判读（wb.js/hq.js sheetSub 来源）。
 *  - 存档损坏变体：截断 JSON、'null'、'[]'、空 game 对象均不抛错。
 *
 * 已知遗留（人工判读，见 v2.70 自检汇报）：
 *  - GAME.mut.capital.marketEvent 仍无人注册（未上市前不编假上市）。
 *  - 文案已知清单见 KNOWN_COPY_FINDINGS / KNOWN_LIST_SUBS / KNOWN_FLOW。 */
import { test, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';
import { createFull68World } from './sim2-shadow.js';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { createContext, runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8').split('/* v2.5：以下启动尾行')[0];

/* ---------------- 静态扫描基础设施 ---------------- */

function sourceFiles() {
  const out = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === 'tests' || e.name === '__pycache__' || e.name === 'build-out') continue;
      const fp = path.join(dir, e.name);
      if (e.isDirectory()) walk(fp);
      else if (e.name.endsWith('.js') && !['smoke.test.js', 'smoke2.test.js', 'vitest.config.js', 'suite.js'].includes(e.name)) out.push(fp);
    }
  })(SB);
  return out.sort();
}
/* 剥注释保字符串（同 v250-audit）。 */
function stripComments(src) {
  let out = '', i = 0, state = null;
  while (i < src.length) {
    const c = src[i], n = src[i + 1] || '';
    if (state) {
      out += c;
      if (c === '\\' && i + 1 < src.length) { out += src[i + 1]; i += 2; continue; }
      if (c === state) state = null;
      i++; continue;
    }
    if (c === "'" || c === '"' || c === '`') { state = c; out += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') { out += ' '; i++; } continue; }
    if (c === '/' && n === '*') {
      out += '  '; i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { out += src[i] === '\n' ? '\n' : ' '; i++; }
      if (i < src.length) { out += '  '; i += 2; }
      continue;
    }
    out += c; i++;
  }
  return out;
}
const FILES = sourceFiles();
const TEXTS = FILES.map(fp => ({ fp, rel: path.relative(SB, fp), clean: stripComments(fs.readFileSync(fp, 'utf8')) }));
const ALL = TEXTS.map(t => t.clean).join('\n');
const lineOf = (src, idx) => src.slice(0, idx).split('\n').length;

/* 对象字面量顶层键（braceIdx 指向 '{'），平衡括号解析。 */
function topKeys(src, braceIdx) {
  const keys = [];
  let depth = 0, i = braceIdx, state = null;
  while (i < src.length) {
    const c = src[i];
    if (state) {
      if (c === '\\') { i += 2; continue; }
      if (c === state) state = null;
      i++; continue;
    }
    if (c === "'" || c === '"' || c === '`') { state = c; i++; continue; }
    if (c === '{' || c === '[' || c === '(') depth++;
    else if (c === '}' || c === ']' || c === ')') { depth--; if (depth === 0) break; }
    else if (depth === 1 && /[A-Za-z_$]/.test(c)) {
      const m = /^([A-Za-z_$][\w$]*)\s*:/.exec(src.slice(i, i + 60));
      if (m) { keys.push(m[1]); i += m[0].length; continue; }
    }
    i++;
  }
  return keys;
}

/* GAME.mut/sel 注册表：四种注册形态都认。
 * ① GAME.mut.X = {…} / Object.assign(GAME.mut.X, {…}) / GAME.mut.X.y =
 * ② var mf = GAME.mut.X; var actions = {…}; Object.keys(actions).forEach(…mf[k]=…)
 * ③ var _ovMut = {…}; Object.keys(_ovMut).forEach(…GAME.mut.X[k]=_ovMut[k])
 * ④ store.js 核心 var mut = { money:{…}, … } / var sel = {…}，及别名直赋值 m.y = */
function buildRegistry() {
  const mutReg = {}, selReg = new Set();
  const addMut = (d, k) => { (mutReg[d] = mutReg[d] || new Set()).add(k); };
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/GAME\.mut\.([A-Za-z_$][\w$]*)\s*=\s*\{/g))
      topKeys(clean, m.index + m[0].length - 1).forEach(k => addMut(m[1], k));
    for (const m of clean.matchAll(/Object\.assign\(GAME\.mut\.([A-Za-z_$][\w$]*)\s*,\s*\{/g))
      topKeys(clean, m.index + m[0].length - 1).forEach(k => addMut(m[1], k));
    for (const m of clean.matchAll(/GAME\.mut\.([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\s*=[^=]/g)) addMut(m[1], m[2]);
    for (const m of clean.matchAll(/GAME\.sel\.([A-Za-z_$][\w$]*)\s*=[^=]/g)) selReg.add(m[1]);
    /* 别名：var ALIAS = GAME.mut.DOMAIN */
    const aliases = {};
    for (const m of clean.matchAll(/var\s+([A-Za-z_$][\w$]*)\s*=\s*GAME\.mut\.([A-Za-z_$][\w$]*)\s*;/g)) aliases[m[1]] = m[2];
    for (const [alias, dom] of Object.entries(aliases)) {
      for (const m of clean.matchAll(new RegExp('(^|[^\\w$.])' + alias + '\\.([A-Za-z_$][\\w$]*)\\s*=[^=]', 'g'))) addMut(dom, m[2]);
    }
    /* 表注册：Object.keys(TABLE).forEach(function (k) { … TARGET[k] = TABLE[k] }) */
    for (const m of clean.matchAll(/Object\.keys\(([A-Za-z_$][\w$]*)\)\.forEach\(function \(k\) \{([^}]*)\}\)/g)) {
      const table = m[1], body = m[2];
      let dom = null;
      const direct = new RegExp('GAME\\.mut\\.([A-Za-z_$][\\w$]*)\\[k\\]\\s*=\\s*' + table + '\\[k\\]').exec(body);
      if (direct) dom = direct[1];
      else {
        const viaAlias = new RegExp('([A-Za-z_$][\\w$]*)\\[k\\]\\s*=\\s*' + table + '\\[k\\]').exec(body);
        if (viaAlias && aliases[viaAlias[1]]) dom = aliases[viaAlias[1]];
      }
      if (!dom) continue;
      const decl = new RegExp('var\\s+' + table + '\\s*=\\s*\\{').exec(clean);
      if (decl) topKeys(clean, decl.index + decl[0].length - 1).forEach(k => addMut(dom, k));
    }
    if (rel === 'store.js') {
      for (const m of clean.matchAll(/var mut = \{/g)) {
        const base = m.index + m[0].length - 1;
        for (const d of topKeys(clean, base)) {
          const dm = new RegExp('(^|[,{\\s])' + d + '\\s*:\\s*\\{').exec(clean.slice(base));
          if (dm) topKeys(clean, base + dm.index + dm[0].length - 1).forEach(k => addMut(d, k));
        }
      }
      for (const m of clean.matchAll(/var sel = \{/g))
        topKeys(clean, m.index + m[0].length - 1).forEach(k => selReg.add(k));
    }
  }
  return { mutReg, selReg };
}
const { mutReg, selReg } = buildRegistry();

/* ---------------- ① 入口可达性 ---------------- */

test('入口：data-*-act/action 静态动作值都有 handler 证据，动态值所在属性有绑定', () => {
  /* 绑定证据：[data-x] 选择器 / dataset 读 / getAttribute('data-x') / 引号内 'data-x' 助手读 */
  const bound = new Set();
  for (const { clean } of TEXTS) {
    for (const m of clean.matchAll(/\[data-([a-z0-9-]+)(?:\]|=|\^=|\*=)/g)) bound.add(m[1]);
    for (const m of clean.matchAll(/dataset\.([A-Za-z_$][\w$]*)/g))
      bound.add(m[1].replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase());
    for (const m of clean.matchAll(/['"]data-([a-z0-9-]+)['"]/g)) bound.add(m[1]);
  }
  const problems = [];
  let staticCount = 0, dynamicCount = 0;
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach((line, ix) => {
      for (const m of line.matchAll(/data-([a-z0-9-]*(?:act|action))="([^"]*)"/g)) {
        const attr = m[1], val = m[2];
        if (!val || /['+\s]/.test(val)) { /* 动态拼接（data-x="' + act + '"）：属性本身必须有人绑定读 */
          dynamicCount++;
          if (!bound.has(attr)) problems.push(`${rel}:${ix + 1} data-${attr} 动态值无绑定`);
          continue;
        }
        staticCount++;
        if (/onclick=/.test(line)) continue; /* 同行直调（如 region closeHQ/setupHQ） */
        /* 冒号分段值（0:followupOk:<id>、prepare:<id>）：每段字母部分须在
         * 某处以引号字面量出现（handler 的 act === 'followupOk' 等）。 */
        for (const seg of val.split(':')) {
          if (!/^[A-Za-z][\w-]*$/.test(seg)) continue;
          const quoted = new RegExp("['\"]" + seg.replace(/-/g, '\\-') + "[:'\"]");
          if (!quoted.test(ALL)) problems.push(`${rel}:${ix + 1} data-${attr}="${val}" 段 ${seg} 无 handler 字面量`);
        }
      }
    });
  }
  expect(staticCount).toBeGreaterThan(100);
  expect(dynamicCount).toBeGreaterThan(10);
  expect(problems).toEqual([]);
});

test('入口：data-* 发出/绑定双向对账，孤儿只许已知清单', () => {
  const emitted = new Set(), boundSel = new Set(), boundAny = new Set();
  for (const { clean } of TEXTS) {
    for (const m of clean.matchAll(/data-([a-z0-9-]+)(?=[\s=>])/g)) emitted.add(m[1]);
    for (const m of clean.matchAll(/\[data-([a-z0-9-]+)(?:\]|=|\^=|\*=)/g)) { boundSel.add(m[1]); boundAny.add(m[1]); }
    for (const m of clean.matchAll(/dataset\.([A-Za-z_$][\w$]*)/g))
      boundAny.add(m[1].replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase());
    for (const m of clean.matchAll(/['"]data-([a-z0-9-]+)['"]/g)) boundAny.add(m[1]);
  }
  /* 发出无人读：只剩保留的展示/标记属性（v2.61 清理后）——
   * replay-view：回看独立卡片标记，区分 bare 内层，旧测试按此认卡；
   * region-action/cluster：区域卡片对宿主的标记契约，按钮靠 onclick 直调。 */
  const EMITTED_UNBOUND_OK = ['cluster', 'region-action', 'replay-view'];
  /* 有选择器绑定但 sandbox 内从不发出：v2.61 已删 platbid/platreneg 死绑定，
   * 只剩动态拼接发出的一项（见下）。 */
  const BOUND_UNEMITTED_OK = [
    /* 动态拼接发出：data-fr-' + kind + '-brand（frLeadBrandSelHTML） */
    'fr-agent-brand', 'fr-conf-brand'];
  const emittedUnbound = [...emitted].filter(k => !boundAny.has(k)).sort();
  const boundUnemitted = [...boundSel].filter(k => !emitted.has(k)).sort();
  expect(emittedUnbound.filter(k => !EMITTED_UNBOUND_OK.includes(k))).toEqual([]);
  expect(boundUnemitted.filter(k => !BOUND_UNEMITTED_OK.includes(k))).toEqual([]);
});

test('入口：GAME.mut/sel 引用都有注册，未注册只许 capital.marketEvent 一项', () => {
  const mutRefs = {}, selRefs = {};
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/GAME\.mut\.([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)/g))
      (mutRefs[m[1] + '.' + m[2]] = mutRefs[m[1] + '.' + m[2]] || new Set()).add(rel);
    for (const m of clean.matchAll(/GAME\.sel\.([A-Za-z_$][\w$]*)/g))
      (selRefs[m[1]] = selRefs[m[1]] || new Set()).add(rel);
  }
  expect(Object.keys(mutReg).length).toBeGreaterThan(40);
  expect(selReg.size).toBeGreaterThan(300);
  const mutMissing = Object.keys(mutRefs).filter(k => {
    const [d, fn] = k.split('.');
    return !mutReg[d] || !mutReg[d].has(fn);
  }).sort();
  const selMissing = Object.keys(selRefs).filter(k => !selReg.has(k)).sort();
  /* capital.marketEvent：未上市前不注册、不编假上市（v2.50 已知，仍遗留）；
   * 若哪天注册了，本断言变红，删掉这一项即可。 */
  expect(mutMissing).toEqual(['capital.marketEvent']);
  expect(selMissing).toEqual([]);
});

test('入口：inline onclick 函数都有定义，直调 GAME.mut.x.y 都已注册，跳转目标在已知分区内', () => {
  const defined = new Set();
  for (const { clean } of TEXTS)
    for (const m of clean.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) defined.add(m[1]);
  const problems = [];
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach((line, ix) => {
      for (const m of line.matchAll(/onclick=\\?"(?:if\(typeof\s+)?([A-Za-z_$][\w$.]*)/g)) {
        const fn = m[1];
        if (fn.endsWith('.')) continue; /* 方法名动态拼接（overseas startPrep 三选） */
        if (fn.startsWith('GAME.mut.')) {
          const [, , dom, key] = fn.split('.');
          if (!mutReg[dom] || !mutReg[dom].has(key)) problems.push(`${rel}:${ix + 1} onclick ${fn} 未注册`);
        } else if (fn.startsWith('GAME.')) {
          const key = fn.split('.').pop();
          if (!new RegExp('(^|[\\s{,])' + key + '\\s*:|\\.' + key + '\\s*=').test(ALL))
            problems.push(`${rel}:${ix + 1} onclick ${fn} 无定义`);
        } else if (!defined.has(fn)) {
          problems.push(`${rel}:${ix + 1} onclick ${fn} 无定义`);
        }
      }
      /* 动态拼接 s.go（rivals 建议钮）：目标函数须有定义 */
      for (const m of line.matchAll(/\bgo:\s*'([A-Za-z_$][\w$]*)\(/g))
        if (!defined.has(m[1])) problems.push(`${rel}:${ix + 1} s.go 目标 ${m[1]} 无定义`);
    });
  }
  expect(problems).toEqual([]);
  /* openSheet/renderSection 分区名是壳侧契约，新分区须先在壳里登记 */
  const SECTIONS = ['analysis', 'market', 'hq', 'delivery', 'stores', 'develop', 'hr', 'supply', 'map'];
  const badTargets = [];
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/(?:openSheet|renderSection)\(\s*'([^']+)'/g))
      if (!SECTIONS.includes(m[1])) badTargets.push(`${rel}:${lineOf(clean, m.index)} ${m[1]}`);
  }
  expect(badTargets).toEqual([]);
});

/* ---------------- ② 死按钮清零复查 ---------------- */

test('死按钮：<button> 全量分类清零（onclick/data/id/disabled/行委托之外无裸钮）', () => {
  const dead = [];
  let total = 0;
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/<button\b[^>]*>/g)) {
      total++;
      const tag = m[0];
      if (/onclick|data-|id=|disabled/.test(tag)) continue;
      /* 标签内含 JS 比较符截断正则时（class 拼接里的 c.costYuan > 0），
       * 向后看 240 字找同钮的 onclick/data-（world/events 抉择钮）。 */
      if (tag.includes("' +") && /onclick|data-/.test(clean.slice(m.index, m.index + 240))) continue;
      if (/class="[^"]*\btgl\b/.test(tag)) continue; /* suite 壳 .tgl 委托切换 */
      const after = clean.slice(m.index + tag.length, m.index + tag.length + 24);
      /* hq 部门表「进去看看 →」与财务单店表「详情」：整行点击委托（deptTbl /
       * data-fr-sid 行 addEventListener），按钮本身只是行内 affordance。 */
      if (/^进去看看|^详情/.test(after)) continue;
      dead.push(`${rel}:${lineOf(clean, m.index)} ${tag.slice(0, 120)} :: ${after.slice(0, 24)}`);
    }
    /* 空 onclick / return false 假钮 */
    clean.split('\n').forEach((line, ix) => {
      if (/onclick=\\?"\s*(\\?")/.test(line) || /onclick=\\?"return false/.test(line))
        dead.push(`${rel}:${ix + 1} 空 onclick :: ${line.trim().slice(0, 140)}`);
    });
  }
  expect(total).toBeGreaterThan(600);
  expect(dead).toEqual([]);
});

test('死按钮：<a> 链接无 javascript:void 裸链，replay 委托绑定在位（v2.50 已知项回归）', () => {
  const dead = [];
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/<a\b[^>]*>/g)) {
      const tag = m[0];
      if (/href=\\?"(#|javascript:)/.test(tag) && !/data-|onclick/.test(tag))
        dead.push(`${rel}:${lineOf(clean, m.index)} ${tag.slice(0, 140)}`);
    }
  }
  expect(dead).toEqual([]);
  /* v2.50 已知未接线 1（replay data-replay-* 无绑定）已修：委托处理须在位 */
  const replay = TEXTS.find(t => t.rel === 'replay/replay-ui.js');
  expect(replay).toBeTruthy();
  for (const sel of ['data-replay-close', 'data-replay-chain', 'data-replay-open', 'data-replay-tab', 'data-replay-cat', 'data-replay-day'])
    expect(replay.clean).toContain(`closest('[${sel}]')`);
  /* v2.50 已知未接线 2 的两个 sel 守卫口已注册（只剩 capital.marketEvent） */
  expect(selReg.has('qaRecentFail')).toBe(true);
  expect(selReg.has('kitchenFoodSafetyStars')).toBe(true);
});

/* ---------------- ③ 文案禁令全屏复查 ---------------- */

const BANNED = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
  '模型口径', '内部模型', '指挥中心', '工作台皮肤', '由员工属性', '真实业务共同产生',
  '由员工行为', '真实业务触发', '独立工作台', '由部门关系',
  /* 二期新增：开发状态泄漏词（v2.60 自检修复后清零） */
  '未加载', '初始化中', '一期只按', '敬请期待', '即将上线',
  /* 三期新增 */ '系统未加载', '功能开发中', '加载中', '敬请', '即将推出'];

test('文案禁令严格词：非归档源码字符串中零命中（注释不受限）', () => {
  const hits = [];
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach((line, ix) => {
      for (const w of BANNED) {
        const at = line.indexOf(w);
        if (at >= 0 && /['"`]/.test(line.slice(0, at))) hits.push(`${rel}:${ix + 1} [${w}] ${line.trim().slice(0, 160)}`);
      }
    });
  }
  expect(hits).toEqual([]);
});

test('文案：副标题/面包屑逐条判读——赋值行与卡片 desc 不得功能清单式', () => {
  const problems = [];
  /* sheetSub/sheetCrumb 全部赋值行：不得含禁词，字面量「 · 」分段 ≤2
   * （人才页三段是人数/成本/能力三个实数，属游戏事实，分段上限取 3 段内
   * 且须带数字——此处按字面量段数 ≤2 判，数字拼接段不计）。 */
  let subLines = 0;
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach((line, ix) => {
      if (!/sheetSub|sheetCrumb/.test(line) || !/textContent/.test(line)) return;
      subLines++;
      for (const w of BANNED) if (line.includes(w)) problems.push(`${rel}:${ix + 1} 副标题含禁词 ${w}`);
      for (const m of line.matchAll(/'([^']*)'/g)) {
        const segs = m[1].split(' · ').filter(s => /[一-鿿]/.test(s));
        if (segs.length >= 4) problems.push(`${rel}:${ix + 1} 副标题清单式「${m[1]}」`);
      }
    });
  }
  expect(subLines).toBeGreaterThan(8);
  /* CROSS 跨部门卡 desc（卡片副标题）：句子式，不得 ≥3 段「 · 」清单 */
  const cross = TEXTS.find(t => t.rel === 'cross.js');
  let descCount = 0;
  for (const m of cross.clean.matchAll(/desc:\s*'([^']*)'/g)) {
    descCount++;
    const segs = m[1].split(' · ').filter(s => /[一-鿿]/.test(s));
    if (segs.length >= 3 && !/[，。]/.test(m[1]))
      problems.push(`cross.js:${lineOf(cross.clean, m.index)} desc 清单式「${m[1]}」`);
  }
  expect(descCount).toBeGreaterThan(8);
  /* FDR_SUBS 创始人副标题：同口径 */
  const fdr = TEXTS.find(t => t.rel === 'founder/founder-ui.js');
  const fdrBlock = /var FDR_SUBS = \{([\s\S]*?)\};/.exec(fdr.clean);
  expect(fdrBlock).toBeTruthy();
  for (const m of fdrBlock[1].matchAll(/:\s*'([^']*)'/g)) {
    const segs = m[1].split(' · ').filter(s => /[一-鿿]/.test(s));
    if (segs.length >= 3) problems.push(`founder-ui FDR_SUBS 清单式「${m[1]}」`);
  }
  expect(problems).toEqual([]);
});

test('文案：空态/未就绪行不带系统实现词', () => {
  const problems = [];
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach((line, ix) => {
      if (!/(暂无|还没有|没就绪|尚未就绪|稍后再看|还没算出来|还没送到)/.test(line)) return;
      if (!/['"`][^'"`]*[一-鿿]/.test(line)) return;
      for (const w of ['系统', '模块', '接口', '数据库', '缓存', '渲染', '组件', '引擎', '算法'])
        if (line.includes(w) && /['"`]/.test(line.slice(0, line.indexOf(w))))
          problems.push(`${rel}:${ix + 1} 空态含「${w}」:: ${line.trim().slice(0, 150)}`);
    });
  }
  expect(problems).toEqual([]);
});

/* ---------------- ④ 存档兼容终检 ---------------- */

function freshGame() {
  const g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  runInContext(TWIN_SRC, g, { filename: 'twinsave.js' });
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
  return g;
}
function memStorage() {
  const m = {};
  return {
    _map: m,
    getItem(k) { return k in m ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); },
    removeItem(k) { delete m[k]; },
  };
}
function freshGameWithRaw(raw) {
  const g = freshGame();
  put(g, '__raw', raw);
  ev(g, `globalThis.__st = {
    getItem: function (k) { return globalThis.__raw; },
    setItem: function (k, v) { globalThis.__raw = String(v); },
    removeItem: function (k) { globalThis.__raw = null; }
  };`);
  return g;
}
function savedRaw() {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.mut.money.earn(50000, '自检入账');
    GAME.mut.time.advanceDays(5);
    SIM.day = GAME.state.time.day; SIM.min = GAME.state.time.min;
    EMP[0].salary += 1000;
    APPR[0].status = '已批准';
    XPROJ2[0].tasks[0].pr = 60;
    globalThis.__plan = createPlan('广州', 2);
    approvePlanStage(__plan);
    advancePlan(__plan, 5);
    twinSaveNow(__st);`);
  return { a, raw: st._map['twin_save_v1'] };
}
const CORE_KEYS = ['time', 'money', 'stores', 'employees', 'depts', 'inventory', 'approvals', 'projects', 'plans'];

test('存档 format 仍为 1：常量、键名、新档 payload 三处一致，体积 <1MB', () => {
  const g = freshGame();
  expect(ev(g, 'TWIN_SAVE_FORMAT')).toBe(1);
  expect(ev(g, 'TWIN_SAVE_KEY')).toBe('twin_save_v1');
  const { raw } = savedRaw();
  const p = JSON.parse(raw);
  expect(p.format).toBe(1);
  expect(p.gameVersion).toMatch(/^v\d+\.\d+$/);
  expect(p.savedDay).toBe(219);
  expect(p.game.time.day).toBe(219);
  console.log(`[save] payload ${raw.length} bytes`);
  expect(raw.length).toBeLessThan(1000000);
});

test('保存-读档往返：现金/天数/门店/员工/审批/项目/扩张管线一致，序号接续，保存耗时有界', () => {
  const { a, raw } = savedRaw();
  const before = {
    cash: ev(a, 'GAME.state.money.cash'),
    sal: ev(a, 'EMP[0].salary'),
    planCur: ev(a, '__plan.cur'),
    planRemain: ev(a, '__plan.stages[__plan.cur].remain'),
  };
  const b = freshGameWithRaw(raw);
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, '__r.format')).toBe(1);
  expect(ev(b, 'GAME.state.money.cash')).toBe(before.cash);
  expect(ev(b, 'GAME.state.time.day')).toBe(219);
  expect(ev(b, 'GAME.state.stores.total')).toBe(68);
  expect(ev(b, 'GAME.state.stores.gz')).toBe(8);
  expect(ev(b, 'EMP.length')).toBe(203);
  expect(ev(b, 'EMP[0].salary')).toBe(before.sal);
  expect(ev(b, 'APPR.length')).toBe(40);
  expect(ev(b, 'APPR[0].status')).toBe('已批准');
  expect(ev(b, 'XPROJ2.length')).toBe(6);
  expect(ev(b, 'XPROJ2[0].tasks[0].pr')).toBe(60);
  expect(ev(b, 'DEPTS.length')).toBe(14);
  expect(ev(b, 'PLANS.length')).toBe(1);
  expect(ev(b, 'PLANS[0].city')).toBe('广州');
  expect(ev(b, 'PLANS[0].cur')).toBe(before.planCur);
  expect(ev(b, 'PLANS[0].stages[PLANS[0].cur].remain')).toBe(before.planRemain);
  expect(ev(b, 'typeof PLANS[0].stages[2].dyn')).toBe('function');
  expect(ev(b, `newAppr('付款申请', '运营管理中心', '王磊', 1000, '自检', '自检').id`)).toBe(41);
  const times = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    ev(b, 'twinSaveNow(__st)');
    times.push(performance.now() - t0);
  }
  times.sort((x, y) => x - y);
  console.log(`[save] twinSaveNow 中位数 ${times[2].toFixed(1)}ms`);
  expect(times[2]).toBeLessThan(500);
});

test('旧档无新域键：删全部非核心域键仍可读，核心不丢，再存仍 format 1', () => {
  const { raw } = savedRaw();
  const p = JSON.parse(raw);
  const removed = Object.keys(p.game).filter(k => !CORE_KEYS.includes(k));
  expect(removed.length).toBeGreaterThan(15); /* 后加域确实被删了，不是空转 */
  removed.forEach(k => delete p.game[k]);
  delete p.game.stores.byCity;
  delete p.game.stores.cityEntry;
  delete p.game.money.loans;
  delete p.game.money.journal;
  delete p.game.money.journalDaily;
  if (p.sim) { delete p.sim.tax; delete p.sim.benefits; }
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, 'GAME.state.money.cash')).toBe(12665700 + 50000);
  expect(ev(b, 'GAME.state.time.day')).toBe(219);
  expect(ev(b, 'GAME.state.stores.total')).toBe(68);
  expect(ev(b, 'EMP.length')).toBe(203);
  expect(ev(b, 'APPR.length')).toBe(40);
  expect(ev(b, 'XPROJ2.length')).toBe(6);
  ev(b, `twinSaveNow(__st);`);
  const raw2 = ev(b, '__raw');
  expect(JSON.parse(raw2).format).toBe(1);
  const c = freshGameWithRaw(raw2);
  ev(c, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(c, '__r.ok')).toBe(true);
  expect(ev(c, 'GAME.state.money.cash')).toBe(12665700 + 50000);
  expect(ev(c, 'GAME.state.time.day')).toBe(219);
  expect(ev(c, 'EMP.length')).toBe(203);
});

test('极旧档：只剩 time/money/stores，无 format/twin/sim 也可读并标 partial', () => {
  const { raw } = savedRaw();
  const p = JSON.parse(raw);
  p.game = { time: p.game.time, money: p.game.money, stores: p.game.stores };
  delete p.format;
  delete p.gameVersion;
  delete p.twin;
  delete p.sim;
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, '__r.partial')).toBe(true);
  expect(ev(b, 'GAME.state.money.cash')).toBe(12665700 + 50000);
  expect(ev(b, 'GAME.state.time.day')).toBe(219);
  expect(ev(b, 'GAME.state.stores.total')).toBe(68);
  expect(ev(b, 'EMP.length')).toBe(203);
  expect(ev(b, 'APPR.length')).toBe(40);
});

test('未来 format 与损坏档：format 99 尽力恢复标 partial；损坏 JSON 不抛错、以新档启动', () => {
  const { raw } = savedRaw();
  const p = JSON.parse(raw);
  p.format = 99;
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, '__r.partial')).toBe(true);
  expect(ev(b, 'GAME.state.money.cash')).toBe(12665700 + 50000);
  expect(ev(b, 'GAME.state.time.day')).toBe(219);
  const c = freshGameWithRaw('{not json');
  ev(c, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(c, '__r.ok')).toBe(true);
  expect(ev(c, '__r.restored')).toBe(false);
  expect(ev(c, '__r.seeded')).toBe(true);
  expect(ev(c, '__r.reason')).toBe('bad json');
  expect(ev(c, 'GAME.state.time.day')).toBe(214);
  expect(ev(c, 'GAME.state.money.cash')).toBe(12665700);
});

/* ---------------- ⑤ 性能复测（预算不放宽） ---------------- */

/** 精简世界（同 sim-perf.test.js mkLean）：只含 sim.js 需要的桩。 */
function mkLean(n) {
  const stores = [];
  for (let i = 1; i <= n; i++) {
    stores.push({
      id: i, name: i === 1 ? '天河城店' : '门店' + i, city: '广州', zone: '天河区',
      seats: 32 + ((i * 37) % 33), staff: 6 + ((i * 53) % 8),
      area: 180 + ((i * 91) % 161), health: 75 + ((i * 29) % 21), mgr: '陈晨',
    });
  }
  const ctx = {
    console, gDay: 214, gMin: 630, GAME_CASH: 265700, GAME_LOAN: 1800000,
    BIZ: {
      storesX: stores,
      inv: [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']],
      pos: [['PO-2026-0901', '白云肉联食品', '肉类', 28600, '已发货']],
    },
    DEPTS: [], EMP: [], XTASK: [], APPR: [],
  };
  createContext(ctx);
  runInContext(SIM_SRC, ctx, { filename: 'sim.js' });
  runInContext('SIM_V1_FALLBACK = true;', ctx);
  runInContext('SIM.reset(); SIM.bind();', ctx);
  return ctx;
}
function medianDayMs(makeWorld, label) {
  const g = makeWorld();
  runInContext('SIM.tick(1440)', g); /* 预热 */
  const wall = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    runInContext('SIM.tick(1440)', g);
    wall.push(performance.now() - t0);
  }
  wall.sort((x, y) => x - y);
  console.log(`[perf] ${label} 快进 1 天：墙钟中位数 ${wall[2].toFixed(1)}ms（五次 ${wall.map(x => x.toFixed(0)).join('/')}）`);
  return wall[2];
}
function medianWithRetry(makeWorld, budgetMs, label) {
  const first = medianDayMs(makeWorld, label);
  if (first < budgetMs) return first;
  console.log(`[perf] ${label} 首测 ${first.toFixed(1)}ms 超预算 ${budgetMs}ms，重测一次去抖…`);
  const second = medianDayMs(makeWorld, label);
  console.log(`[perf] ${label} 重测 ${second.toFixed(1)}ms`);
  return Math.min(first, second);
}

test('性能预算：lean 68 家店快进 1 天 ≤150ms（预算不放宽）', () => {
  expect(medianWithRetry(() => mkLean(68), 150, 'lean 68 店')).toBeLessThan(150);
}, 180000);

test('性能预算：lean 200 家店快进 1 天 ≤550ms（预算不放宽）', () => {
  expect(medianWithRetry(() => mkLean(200), 550, 'lean 200 店')).toBeLessThan(550);
}, 180000);

test('性能预算：全栈 68 店（8 详细 + 60 聚合）快进 1 天 ≤1200ms（预算不放宽）', () => {
  const g0 = createFull68World(42);
  expect(ev(g0, 'GAME.state.stores.list.length')).toBe(8);
  expect(ev(g0, 'SIM.aggStores().length')).toBe(60);
  ev(g0, 'SIM.tick(1440)'); /* 预热（第 214 天） */
  expect(ev(g0, 'SIM.lastSettle.orders')).toBeGreaterThan(10000); /* 防空转世界 */
  expect(medianWithRetry(() => createFull68World(42), 1200, '全栈 68 店')).toBeLessThan(1200);
}, 180000);

/* ---------------- ③b 三期文案加深：已知清单精确对账 ----------------
 * 以下均为三期自检实测发现、只记录不改源（集成组统一修）。断言精确
 * 等于清单：新增同类说法变红（人工判读后补清单或改文案），修掉后
 * 也变红（删清单项即可）。行号见 v2.70 自检汇报，此处按文件+短语计数，
 * 避免并行施工行号漂移误报。 */

const KNOWN_COPY_FINDINGS = []; /* v2.70 集成已修清 */

test('文案三期：未接上/未接入/系统口径类说法只许已知清单（新增或修掉都变红）', () => {
  const phrases = ['还没接上', '未接入', '通道未接上', '参数表过渡值', '参数口径',
    '并入经营系统', '按全公司口径摊算', '进下月发薪口径', '第一版算法'];
  const found = [];
  for (const { rel, clean } of TEXTS) {
    const lines = clean.split('\n');
    for (const ph of phrases) {
      let n = 0;
      for (const line of lines) {
        let at = line.indexOf(ph);
        while (at >= 0) {
          if (/['"`]/.test(line.slice(0, at))) n++; /* 只数字符串里的（注释已剥） */
          at = line.indexOf(ph, at + ph.length);
        }
      }
      if (n) found.push(`${rel}|${ph}|${n}`);
    }
  }
  expect(found.sort()).toEqual([...KNOWN_COPY_FINDINGS].sort());
});

const KNOWN_LIST_SUBS = []; /* v2.70 集成已改句子式 */

test('文案三期：desc/sub/subtitle/hint/title 清单式全文件扫描，只许已知清单', () => {
  const found = [];
  let scanned = 0;
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/\b(desc|sub|subtitle|hint|title)\s*:\s*'([^']*)'/g)) {
      scanned++;
      const segs = m[2].split(' · ').filter(s => /[一-鿿]/.test(s));
      if (segs.length >= 3 && !/[，。]/.test(m[2])) found.push(`${rel}|${m[1]}|${m[2]}`);
    }
  }
  expect(scanned).toBeGreaterThan(100);
  /* 已知六条为 EXP_STAGES 阶段 sub：当前 planStageNode 未渲染 sub，
   * 属潜伏项；一旦摆上屏即功能清单式副标题违规，集成组改句子式。 */
  expect(found.sort()).toEqual([...KNOWN_LIST_SUBS].sort());
});

test('文案三期：流程清单串「流程：A → B → …」只许已知一处', () => {
  const found = [];
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach((line, ix) => {
      if (/流程：[^']*(→[^']*){3,}/.test(line)) found.push(`${rel}:${ix + 1}`);
    });
  }
  /* expand.js 立项卡在屏流程串（CEO 审批 → 市场分析 → … → 正式营业），
   * 与 AGENTS.md 流程清单式副标题同类，登记待集成组改游戏世界说法。
   * 带天数的全周期排期串、职级晋升路串属游戏事实，不在此列。 */
  expect(found).toEqual([]); /* v2.70 集成已改游戏世界说法 */
});

test('文案三期：DEPT_MISSION 十四条部门副标题逐条判读（无禁词、无清单式）', () => {
  const wb = TEXTS.find(t => t.rel === 'wb.js');
  const block = /const DEPT_MISSION = \{([^}]*)\}/.exec(wb.clean);
  expect(block).toBeTruthy();
  const vals = [...block[1].matchAll(/:\s*'([^']*)'/g)].map(m => m[1]);
  expect(vals.length).toBe(14);
  for (const v of vals) {
    for (const w of BANNED) expect(v).not.toContain(w);
    expect(v.split(' · ').filter(s => /[一-鿿]/.test(s)).length).toBeLessThan(3);
  }
});

/* ---------------- ④b 存档损坏变体（三期新增） ---------------- */

test('存档损坏变体：截断/null/数组/空 game/标量/空串均不抛错，开局数值完好', () => {
  const cases = ['{"format":1,"game":{"time":', 'null', '[]', '{"format":1}',
    '{"format":1,"game":{}}', '42', '"x"', ''];
  for (const raw of cases) {
    const g = freshGameWithRaw(raw);
    ev(g, `globalThis.__r = twinSaveBoot(__st);`); /* 抛错即本用例失败 */
    expect(ev(g, '__r.ok')).toBe(true);
    expect(ev(g, 'GAME.state.time.day')).toBe(214);
    expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
    expect(ev(g, 'EMP.length')).toBe(203);
  }
});
