/* v2.71 开发组 遗留收尾：自检已知清单自动化 + 金额草稿记住状态明示。
 *
 * 一、已知清单自动化（本文件上半）：v270-audit 里手写在断言中的已知
 * 清单（capital.marketEvent 未注册、data-* 孤儿残留、文案已知项、
 * 清单式副标题、流程清单串等）迁到同目录 audit-known-list.json 作
 * 唯一登记处。巡检时自动扫描 sandbox 源码（扫描口径与 v270-audit
 * 一字不放宽：同文件集、同剥注释、同注册表识别、同短语表），逐类
 * 与清单对账：
 *  - 「新增未登记」：源码新出现孤儿/未注册/违规项，变红并逐项报出，
 *    先修源码，确属已知遗留才登记并写 why；
 *  - 「已消失旧登记」：登记项在源码里已不存在，变红提示删清单项，
 *    清单过期不再靠人肉发现；
 *  - 自动生成：AUDIT_KNOWN_UPDATE=1 跑本文件「已知清单对账」用例会
 *    按扫描结果重写清单（旧登记自动清、新增自动登记但 why 留空，
 *    补齐 why 前巡检仍红，防止自动生成吞掉新问题）。普通巡检不写文件。
 *  - 与 v270-audit 手写清单自动交叉核对，两边漂移即变红指出过期边；
 *    v270 退役时删交叉核对段，清单文件继续作唯一登记处。
 * 维护方式详见 audit-known-list.json 的「_维护说明」。
 *
 * 二、金额草稿记住状态明示（本文件下半）：scfinance 勾选框旁状态话
 * 眼下已记住/未记住互斥明示，勾选切换当场换话，行为与 v2.70 不变。
 * 存档格式仍为 1、默认开局零变化由 v270-legacy 继续守。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const KNOWN_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), 'audit-known-list.json');

/* ---------------- 静态扫描基础设施（同 v270-audit 口径） ---------------- */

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
/* 剥注释保字符串（同 v250/v270-audit）。 */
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

/* 对象字面量顶层键（同 v270-audit）。 */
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

/* GAME.mut/sel 注册表：四种注册形态都认（同 v270-audit，不放宽）。 */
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
    const aliases = {};
    for (const m of clean.matchAll(/var\s+([A-Za-z_$][\w$]*)\s*=\s*GAME\.mut\.([A-Za-z_$][\w$]*)\s*;/g)) aliases[m[1]] = m[2];
    for (const [alias, dom] of Object.entries(aliases)) {
      for (const m of clean.matchAll(new RegExp('(^|[^\\w$.])' + alias + '\\.([A-Za-z_$][\\w$]*)\\s*=[^=]', 'g'))) addMut(dom, m[2]);
    }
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

/* ---------------- 已知清单类别与自动扫描 ----------------
 * 每类 scan 返回稳定 key 数组（排序、去重、不带行号）；key 格式与
 * audit-known-list.json 登记一致。新增类别先在此登记扫描口径。 */
const COPY_PHRASES = ['还没接上', '未接入', '通道未接上', '参数表过渡值', '参数口径',
  '并入经营系统', '按全公司口径摊算', '进下月发薪口径', '第一版算法'];

function scanMutSel() {
  const mutRefs = new Set(), selRefs = new Set();
  for (const { clean } of TEXTS) {
    for (const m of clean.matchAll(/GAME\.mut\.([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)/g))
      mutRefs.add(m[1] + '.' + m[2]);
    for (const m of clean.matchAll(/GAME\.sel\.([A-Za-z_$][\w$]*)/g)) selRefs.add(m[1]);
  }
  return {
    mutUnregistered: [...mutRefs].filter(k => {
      const [d, fn] = k.split('.');
      return !mutReg[d] || !mutReg[d].has(fn);
    }).sort(),
    selUnregistered: [...selRefs].filter(k => !selReg.has(k)).sort(),
    stats: { mutDomains: Object.keys(mutReg).length, selRegistered: selReg.size,
      mutRefs: mutRefs.size, selRefs: selRefs.size },
  };
}
function scanDataOrphans() {
  const emitted = new Set(), boundSel = new Set(), boundAny = new Set();
  for (const { clean } of TEXTS) {
    for (const m of clean.matchAll(/data-([a-z0-9-]+)(?=[\s=>])/g)) emitted.add(m[1]);
    for (const m of clean.matchAll(/\[data-([a-z0-9-]+)(?:\]|=|\^=|\*=)/g)) { boundSel.add(m[1]); boundAny.add(m[1]); }
    for (const m of clean.matchAll(/dataset\.([A-Za-z_$][\w$]*)/g))
      boundAny.add(m[1].replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase());
    for (const m of clean.matchAll(/['"]data-([a-z0-9-]+)['"]/g)) boundAny.add(m[1]);
  }
  return {
    dataEmittedUnbound: [...emitted].filter(k => !boundAny.has(k)).sort(),
    dataBoundUnemitted: [...boundSel].filter(k => !emitted.has(k)).sort(),
    stats: { emitted: emitted.size, boundSel: boundSel.size },
  };
}
function scanCopyFindings() {
  const found = [];
  for (const { rel, clean } of TEXTS) {
    const lines = clean.split('\n');
    for (const ph of COPY_PHRASES) {
      let n = 0;
      for (const line of lines) {
        let at = line.indexOf(ph);
        while (at >= 0) {
          if (/['"`]/.test(line.slice(0, at))) n++;
          at = line.indexOf(ph, at + ph.length);
        }
      }
      if (n) found.push(`${rel}|${ph}|${n}`);
    }
  }
  return found.sort();
}
function scanListSubs() {
  const counts = new Map();
  let scanned = 0;
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/\b(desc|sub|subtitle|hint|title)\s*:\s*'([^']*)'/g)) {
      scanned++;
      const segs = m[2].split(' · ').filter(s => /[一-鿿]/.test(s));
      if (segs.length >= 3 && !/[，。]/.test(m[2])) {
        const k = `${rel}|${m[1]}|${m[2]}`;
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    }
  }
  /* key 带次数：同一清单式副标题再多一处也算新增，不被旧登记吞掉 */
  return { keys: [...counts.entries()].map(([k, n]) => `${k}|${n}`).sort(), scanned };
}
function scanFlowStrings() {
  const counts = new Map();
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach(line => {
      if (!/流程：[^']*(→[^']*){3,}/.test(line)) return;
      const quoted = /'([^']*流程：[^']*)'/.exec(line);
      const k = `${rel}|${quoted ? quoted[1] : line.trim().slice(0, 120)}`;
      counts.set(k, (counts.get(k) || 0) + 1);
    });
  }
  return [...counts.entries()].map(([k, n]) => `${k}|${n}`).sort();
}

const CATEGORIES = ['mutUnregistered', 'selUnregistered', 'dataEmittedUnbound',
  'dataBoundUnemitted', 'copyFindings', 'listSubs', 'flowStrings'];

function scanAll() {
  const ms = scanMutSel();
  const da = scanDataOrphans();
  const ls = scanListSubs();
  return {
    scanned: {
      mutUnregistered: ms.mutUnregistered,
      selUnregistered: ms.selUnregistered,
      dataEmittedUnbound: da.dataEmittedUnbound,
      dataBoundUnemitted: da.dataBoundUnemitted,
      copyFindings: scanCopyFindings(),
      listSubs: ls.keys,
      flowStrings: scanFlowStrings(),
    },
    stats: { files: FILES.length, ...ms.stats, ...da.stats, listSubsScanned: ls.scanned },
  };
}

/* ---------------- 清单读取 / 校验 / 对账 / 自动生成 ---------------- */

function readKnown() {
  return JSON.parse(fs.readFileSync(KNOWN_PATH, 'utf8'));
}
function knownKeys(doc, cat) {
  const c = doc && doc.categories && doc.categories[cat];
  return c && Array.isArray(c.items) ? c.items.map(it => it && it.key) : [];
}
/* 清单格式校验：类别齐全、每项只有 key/why、why 非空、排序去重。
 * 返回问题清单（空数组 = 合格），供真清单与合成用例共用。 */
function validateKnown(doc) {
  const problems = [];
  if (!doc || typeof doc !== 'object') return ['清单不是对象'];
  if (!Array.isArray(doc['_维护说明']) || !doc['_维护说明'].length)
    problems.push('缺「_维护说明」，维护方式无处可查');
  const cats = doc.categories && typeof doc.categories === 'object' ? doc.categories : {};
  for (const cat of CATEGORIES)
    if (!cats[cat]) problems.push(`缺类别 ${cat}（先在 CATEGORIES 登记扫描口径，再补清单类别）`);
  for (const cat of Object.keys(cats))
    if (!CATEGORIES.includes(cat)) problems.push(`未知类别 ${cat}（无扫描口径的登记等于没人巡检，删掉或先补扫描）`);
  for (const cat of CATEGORIES) {
    const c = cats[cat];
    if (!c) continue;
    if (!c['说明'] || !String(c['说明']).trim()) problems.push(`${cat} 缺「说明」`);
    if (!Array.isArray(c.items)) { problems.push(`${cat}.items 不是数组`); continue; }
    const keys = [];
    c.items.forEach((it, i) => {
      if (!it || typeof it !== 'object') { problems.push(`${cat}.items[${i}] 不是对象`); return; }
      const extra = Object.keys(it).filter(k => k !== 'key' && k !== 'why');
      if (extra.length) problems.push(`${cat}「${it.key}」有多余字段 ${extra.join(',')}`);
      if (!it.key || !String(it.key).trim()) problems.push(`${cat}.items[${i}] key 为空`);
      else keys.push(it.key);
      if (!it.why || !String(it.why).trim())
        problems.push(`${cat}「${it.key}」why 为空：写清为什么容忍它、什么时候删，不许自动生成后不补`);
    });
    if (new Set(keys).size !== keys.length) problems.push(`${cat} 有重复 key`);
    if (JSON.stringify(keys) !== JSON.stringify([...keys].sort()))
      problems.push(`${cat} items 未按 key 排序（跑 AUDIT_KNOWN_UPDATE=1 自动生成可排好）`);
  }
  return problems;
}
/* 逐类对账：added = 源码有、清单无（新增未登记）；
 * stale = 清单有、源码无（已消失旧登记，清单过期）。 */
function diffKnown(scanned, doc) {
  const added = {}, stale = {};
  for (const cat of CATEGORIES) {
    const known = new Set(knownKeys(doc, cat));
    const now = new Set(scanned[cat] || []);
    added[cat] = [...now].filter(k => !known.has(k)).sort();
    stale[cat] = [...known].filter(k => !now.has(k)).sort();
  }
  return { added, stale };
}
function formatDiff({ added, stale }) {
  const lines = [];
  for (const cat of CATEGORIES) {
    for (const k of added[cat])
      lines.push(`「新增未登记」${cat}: ${k} —— 先修源码；确属已知遗留才登记到 audit-known-list.json 并写 why`);
    for (const k of stale[cat])
      lines.push(`「已消失旧登记」${cat}: ${k} —— 源码里已不存在，从 audit-known-list.json 删掉本项`);
  }
  if (lines.length)
    lines.push('自动生成：AUDIT_KNOWN_UPDATE=1 npx vitest run tests/unit/v271-audit.test.js -t 已知清单对账（重写后须人工补 why 并复核 diff）');
  return lines.join('\n');
}
/* 自动生成合并：按扫描结果重排清单，存活项保留 why、已消失项清掉、
 * 新增项 why 留空待人工补（校验会拦）。维护说明与类别说明原样保留。 */
function mergeKnownForUpdate(doc, scanned) {
  const out = JSON.parse(JSON.stringify(doc));
  out.categories = out.categories || {};
  for (const cat of CATEGORIES) {
    const oldWhy = {};
    for (const it of (out.categories[cat] && out.categories[cat].items) || [])
      if (it && it.key) oldWhy[it.key] = it.why || '';
    out.categories[cat] = {
      '说明': (out.categories[cat] && out.categories[cat]['说明']) || '',
      items: [...(scanned[cat] || [])].sort().map(key => ({ key, why: oldWhy[key] || '' })),
    };
  }
  for (const cat of Object.keys(out.categories))
    if (!CATEGORIES.includes(cat)) delete out.categories[cat];
  return out;
}

test('已知清单文件格式：类别齐全、每项 key+why、排序去重、维护说明在位', () => {
  const problems = validateKnown(readKnown());
  expect(problems, problems.join('\n')).toEqual([]);
});

test('已知清单对账：自动扫描与清单逐类一致，新增未登记/已消失旧登记都报出', () => {
  const { scanned, stats } = scanAll();
  /* 扫描器自检下限（同 v270 口径）：扫空了先报扫描器坏，不误报清单过期 */
  expect(stats.files).toBeGreaterThan(50);
  expect(stats.mutDomains).toBeGreaterThan(40);
  expect(stats.selRegistered).toBeGreaterThan(300);
  expect(stats.emitted).toBeGreaterThan(50);
  expect(stats.boundSel).toBeGreaterThan(20);
  expect(stats.listSubsScanned).toBeGreaterThan(100);
  console.log('[audit-known] 扫描统计 ' + JSON.stringify(stats) +
    ' 已知项 ' + CATEGORIES.map(c => `${c}=${scanned[c].length}`).join(' '));

  let doc = readKnown();
  if (process.env.AUDIT_KNOWN_UPDATE === '1') {
    doc = mergeKnownForUpdate(doc, scanned);
    fs.writeFileSync(KNOWN_PATH, JSON.stringify(doc, null, 2) + '\n');
    console.log('[audit-known] 已按扫描结果重写 audit-known-list.json，请人工补 why 并复核 diff');
  }
  const problems = validateKnown(doc);
  expect(problems, problems.join('\n')).toEqual([]);
  const diff = diffKnown(scanned, doc);
  const report = formatDiff(diff);
  expect(report, report).toBe('');
});

test('对账机制本身：新增报出、消失报出、自动生成保留 why 清旧登记', () => {
  const doc = readKnown();
  const base = {};
  for (const cat of CATEGORIES) base[cat] = knownKeys(doc, cat).slice();

  /* 一致时无 diff */
  expect(formatDiff(diffKnown(base, doc))).toBe('');

  /* 新增孤儿/未注册：逐项报出且指明类别 */
  const withNew = JSON.parse(JSON.stringify(base));
  withNew.mutUnregistered.push('capital.newOrphan');
  withNew.dataEmittedUnbound.push('new-orphan-attr');
  const d1 = diffKnown(withNew, doc);
  expect(d1.added.mutUnregistered).toEqual(['capital.newOrphan']);
  expect(d1.added.dataEmittedUnbound).toEqual(['new-orphan-attr']);
  expect(formatDiff(d1)).toContain('「新增未登记」mutUnregistered: capital.newOrphan');

  /* 已消失旧登记：清单过期被指出 */
  const withGone = JSON.parse(JSON.stringify(base));
  withGone.mutUnregistered = withGone.mutUnregistered.filter(k => k !== 'capital.marketEvent');
  const d2 = diffKnown(withGone, doc);
  expect(d2.stale.mutUnregistered).toEqual(['capital.marketEvent']);
  expect(formatDiff(d2)).toContain('「已消失旧登记」mutUnregistered: capital.marketEvent');

  /* 自动生成：存活项 why 保留、消失项清掉、新增项 why 留空且校验拦下 */
  const merged = mergeKnownForUpdate(doc, withNew);
  const kept = merged.categories.mutUnregistered.items.find(it => it.key === 'capital.marketEvent');
  expect(kept.why).toContain('未上市');
  const fresh = merged.categories.mutUnregistered.items.find(it => it.key === 'capital.newOrphan');
  expect(fresh.why).toBe('');
  expect(validateKnown(merged).join('\n')).toContain('capital.newOrphan');
  const mergedGone = mergeKnownForUpdate(doc, withGone);
  expect(knownKeys(mergedGone, 'mutUnregistered')).not.toContain('capital.marketEvent');
  expect(validateKnown(mergedGone)).toEqual([]);
  expect(formatDiff(diffKnown(withGone, mergedGone))).toBe('');

  /* 格式校验拦得住：重复、未排序、缺类别、未知类别 */
  const bad = JSON.parse(JSON.stringify(doc));
  bad.categories.dataEmittedUnbound.items.push({ key: 'cluster', why: '重复登记' });
  bad.categories.bogusCat = { '说明': '无扫描口径', items: [] };
  delete bad.categories.flowStrings;
  const probs = validateKnown(bad).join('\n');
  expect(probs).toContain('重复 key');
  expect(probs).toContain('未知类别 bogusCat');
  expect(probs).toContain('缺类别 flowStrings');
});

test('与 v270-audit 手写清单交叉核对：两边漂移即指出过期边', () => {
  const v270Path = path.join(path.dirname(fileURLToPath(import.meta.url)), 'v270-audit.test.js');
  const src = stripComments(fs.readFileSync(v270Path, 'utf8'));
  const extract = (re, what, keyRe) => {
    const m = re.exec(src);
    expect(m, `v270-audit 里找不到${what}，手写清单结构变了：更新本交叉核对或在 v270 退役时删本段`).toBeTruthy();
    /* keyRe 过滤注释里混进提取区的引号串（如动态拼接说明里的 ' + kind + '） */
    return [...m[1].matchAll(/'([^']*)'/g)].map(x => x[1])
      .filter(k => !keyRe || keyRe.test(k)).sort();
  };
  const doc = readKnown();
  const pairs = [
    ['dataEmittedUnbound', extract(/EMITTED_UNBOUND_OK\s*=\s*\[([^\]]*)\]/, 'EMITTED_UNBOUND_OK', /^[a-z0-9-]+$/)],
    ['dataBoundUnemitted', extract(/BOUND_UNEMITTED_OK\s*=\s*\[([^\]]*)\]/, 'BOUND_UNEMITTED_OK', /^[a-z0-9-]+$/)],
    ['mutUnregistered', extract(/expect\(mutMissing\)\.toEqual\(\[([^\]]*)\]\)/, 'mutMissing 断言', /^[A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*$/)],
    ['selUnregistered', extract(/expect\(selMissing\)\.toEqual\(\[([^\]]*)\]\)/, 'selMissing 断言', /^[A-Za-z_$][\w$]*$/)],
    ['copyFindings', extract(/KNOWN_COPY_FINDINGS\s*=\s*\[([^\]]*)\]/, 'KNOWN_COPY_FINDINGS')],
    /* v271 listSubs key 带次数，交叉核对时剥掉次数与 v270 原格式比 */
    ['listSubs', extract(/KNOWN_LIST_SUBS\s*=\s*\[([^\]]*)\]/, 'KNOWN_LIST_SUBS')],
  ];
  for (const [cat, v270List] of pairs) {
    const mine = knownKeys(doc, cat)
      .map(k => (cat === 'listSubs' ? k.replace(/\|\d+$/, '') : k)).sort();
    expect(mine, `${cat} 与 v270-audit 手写清单不一致：以 audit-known-list.json 为准同步 v270，或确认哪边过期`).toEqual(v270List);
  }
  /* flowStrings：v270 断言是文件:行号清单，v271 是文件|原文|次数，
   * 按文件与总处数核对（行号漂移不误报）。 */
  const v270Flow = extract(/流程清单串[\s\S]*?expect\(found\)\.toEqual\(\[([^\]]*)\]\)/, '流程清单串断言');
  const myFlow = knownKeys(doc, 'flowStrings');
  const myFlowTotal = myFlow.reduce((n, k) => n + (+k.split('|').pop() || 0), 0);
  expect(myFlowTotal, 'flowStrings 处数与 v270-audit 不一致').toBe(v270Flow.length);
  expect([...new Set(myFlow.map(k => k.split('|')[0]))].sort())
    .toEqual([...new Set(v270Flow.map(k => k.split(':')[0]))].sort());
});

/* ---------------- 金额草稿记住状态明示（scfinance） ---------------- */

const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法/;
const REMEMBERED_TEXT = '眼下已记住：刷新或读档后，票面金额和担保金额还是你填的这两个数；取消勾选就忘掉记下的数。';
const FORGOTTEN_TEXT = '眼下未记住：这两个数只在这一页开着的时候留着，刷新、关掉再打开、读另一份存档或新开局，就回到 ¥100,000 和 ¥200,000；勾上就记住。'; /* 测试环境留不住同页草稿时照实说的那句；能留住时的句子在 v276-legacy 验 */

function scfGame() {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'scfinance.js'), 'utf8'), g, { filename: 'scfinance.js' });
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
/* 摆一排假界面元素，验勾选切换当场换状态话（不靠重摆整卡）。 */
function fakeDom(g, noteVal, guaranteeVal) {
  ev(g, `globalThis.__els = {
      scfRememberAmountDraft: { checked: false },
      scfRememberAmountDraftStatus: { textContent: '' },
      scfNoteAmount: { value: ${JSON.stringify(noteVal)} },
      scfGuaranteeAmount: { value: ${JSON.stringify(guaranteeVal)} },
      scfNotePreview: { textContent: '' },
      scfGuaranteePreview: { textContent: '' } };
    document = { getElementById: function (id) { return __els[id] || null; } };`);
}

test('金额状态默认明示未记住：状态话在卡上、勾选没勾、开局零落键', () => {
  const g = scfGame();
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('id="scfRememberAmountDraft" type="checkbox"');
  expect(html).not.toContain('id="scfRememberAmountDraft" type="checkbox" checked');
  expect(html).toContain('<span id="scfRememberAmountDraftStatus">' + FORGOTTEN_TEXT + '</span>');
  expect(html).not.toContain('眼下已记住');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(ev(g, 'scfAmountDraftRememberStatusText()')).toBe(FORGOTTEN_TEXT);
  expect(J(g, 'scfinanceOverview()').amountDraftStatusText).toBe(FORGOTTEN_TEXT);
  expect(J(g, 'scfinanceOverview()').amountDraftRemember).toBe(false);
  /* 只看状态不落键、不动现金，默认开局样子照旧 */
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
});

test('金额状态随勾选切换当场变：勾上已记住、取消未记住，行为不变', () => {
  const g = scfGame();
  fakeDom(g, '345678', '765432');
  ev(g, 'scfSetAmountDraftRememberUI(true)');
  expect(ev(g, '__els.scfRememberAmountDraft.checked')).toBe(true);
  expect(ev(g, '__els.scfRememberAmountDraftStatus.textContent')).toBe(REMEMBERED_TEXT);
  expect(ev(g, 'scfAmountDraftRememberStatusText()')).toBe(REMEMBERED_TEXT);
  const htmlOn = ev(g, 'scfinanceHTML()');
  expect(htmlOn).toContain('id="scfRememberAmountDraft" type="checkbox" checked');
  expect(htmlOn).toContain('<span id="scfRememberAmountDraftStatus">' + REMEMBERED_TEXT + '</span>');
  expect(htmlOn).not.toContain('眼下未记住');
  expect(htmlOn).not.toMatch(ARCH_WORDS);
  /* 行为与 v2.70 一致：草稿随账保存 */
  expect(J(g, 'GAME.state.scfinance.amountDraft'))
    .toEqual({ remember: true, noteAmount: '345678', guaranteeAmount: '765432' });

  ev(g, 'scfSetAmountDraftRememberUI(false)');
  expect(ev(g, '__els.scfRememberAmountDraft.checked')).toBe(false);
  expect(ev(g, '__els.scfRememberAmountDraftStatus.textContent')).toBe(FORGOTTEN_TEXT);
  const htmlOff = ev(g, 'scfinanceHTML()');
  expect(htmlOff).toContain('<span id="scfRememberAmountDraftStatus">' + FORGOTTEN_TEXT + '</span>');
  expect(htmlOff).not.toContain('眼下已记住');
  /* 取消仍清已存草稿、这一局框里的数先留着 */
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(J(g, 'scfAmountDraftUI()')).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
});

test('金额状态读档/新开局跟随：记下的读档明示已记住，没记下与重置明示未记住', () => {
  const g = scfGame();
  ev(g, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');
    scfSetAmountDraftRememberUI(true);`);
  const saved = ev(g, 'JSON.stringify(GAME.state.scfinance)');

  const g2 = scfGame();
  fakeDom(g2, '100000', '200000');
  ev(g2, `GAME.state.scfinance = JSON.parse(${JSON.stringify(saved)});`);
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  expect(ev(g2, '__els.scfRememberAmountDraftStatus.textContent')).toBe(REMEMBERED_TEXT);
  const html2 = ev(g2, 'scfinanceHTML()');
  expect(html2).toContain(REMEMBERED_TEXT);
  /* 最小世界无供应商/加盟店名单时输入框不摆，数以草稿与已摆回的框为准 */
  expect(J(g2, 'scfAmountDraftUI()')).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  expect(ev(g2, '__els.scfNoteAmount.value')).toBe('345678');
  expect(ev(g2, '__els.scfGuaranteeAmount.value')).toBe('765432');

  /* 新开局重置：状态话当场回未记住、数回预设 */
  ev(g2, 'scfResetAmountDraftUI()');
  expect(ev(g2, '__els.scfRememberAmountDraftStatus.textContent')).toBe(FORGOTTEN_TEXT);
  expect(J(g2, 'scfAmountDraftUI()')).toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });

  /* 旧档没记下草稿：读档明示未记住，默认不勾 */
  const g3 = scfGame();
  ev(g3, `GAME.state.scfinance = { notes: [], guarantees: [], trust: null,
    log: [], lastDay: 214, lastTickDay: 214, seq: 0 };`);
  expect(ev(g3, 'scfinanceRestore()')).toBe(true);
  expect(ev(g3, 'scfAmountDraftRememberStatusText()')).toBe(FORGOTTEN_TEXT);
  expect(ev(g3, 'scfinanceHTML()')).toContain(FORGOTTEN_TEXT);
});
