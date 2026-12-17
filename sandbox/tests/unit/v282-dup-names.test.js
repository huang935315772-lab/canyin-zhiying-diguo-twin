/* v2.82 同名清理防回归：拼进 twin.html 同一全局作用域的 sandbox 文件，
 * 顶层 function/const/let/var/class/window.* 不得同名——同名后定义静默
 * 覆盖先定义（v2.77「集团的品牌」死按钮、品牌来客效果自 v2.40 静默
 * 关闭即此因；v2.81 深查遗留 6 组已于 v2.82 清理，见本文件末尾点名断言）。
 *
 * 扫描范围 = sandbox 下全部 .js，减去不进 twin 拼版作用域者：
 *  - tests/、node_modules/、audit*、*.test.js、vitest.config.js：非游戏代码；
 *  - hq.js / talent.js：手工同步进 twin，但其与 wb.js 等的重叠段
 *    （deptWorkbench、dispVal、secHR）拼版里只保留一份，防漂移另有
 *    twin-repo/scripts/check-hq-talent.mjs 把关，不在本扫描内；
 *  - suite.js / bridge.js / twinsave.js：未拼入 twin 的
 *    旧线文件（secHQ/secHR 等与现行文件同名，但不在同一作用域）。
 *    save-cloud.js 已于 v3.77 纳入 build-twin BLOCKS，进本扫描。
 * 新增拼版文件会自动进扫描；新增不拼版文件若与现行全局同名会先在这里
 * 变红，确认不进同一作用域后再加进下方排除清单并写明理由。
 *
 * 扫描器：先抹掉注释与字符串/模板字面量，再按括号深度只认顶层声明
 * （含多声明符 let a=1, b=2 的 b、解构绑定、window.X= 与裸赋值全局），
 * 函数内局部变量（如 acquire 两个点击回调各自的 var r）不算全局同名。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EXCLUDE_FILES = new Set([
  'hq.js', 'talent.js', 'suite.js', 'bridge.js', 'twinsave.js',
  'vitest.config.js',
]);

function listJs(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === 'tests') continue;
      out.push(...listJs(path.join(dir, e.name), r));
    } else if (e.name.endsWith('.js') && !e.name.endsWith('.test.js')
      && !e.name.startsWith('audit') && !EXCLUDE_FILES.has(r)) {
      out.push(r);
    }
  }
  return out.sort();
}

/* 抹掉注释、字符串/模板/正则字面量（保留换行以便报行号），长度不变。
 * 正则必须抹：/"/ 这类正则里的引号若被当字符串起点，会吞掉后面大段
 * 代码让深度计数失真（immersion-ui.js 实测）。正则与除法的区分看前一
 * 个有效字符：标识符/数字/)/] 之后是除法，其余位置按正则处理。 */
function strip(src) {
  const out = src.split('');
  let i = 0;
  const n = src.length;
  const blank = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
  const prevSig = (pos) => {
    let k = pos - 1;
    while (k >= 0 && /\s/.test(src[k])) k--;
    return k < 0 ? '' : src[k];
  };
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') {
      let j = src.indexOf('\n', i); if (j < 0) j = n;
      blank(i, j); i = j;
    } else if (c === '/' && src[i + 1] === '*') {
      let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2;
      blank(i, j); i = j;
    } else if (c === '/' && !/[\w$)\]]/.test(prevSig(i))) {
      /* 正则字面量：扫到未转义且不在字符类内的收尾 /，含标志位。 */
      let j = i + 1, inClass = false, ok = false;
      while (j < n && src[j] !== '\n') {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '[') inClass = true;
        else if (src[j] === ']') inClass = false;
        else if (src[j] === '/' && !inClass) { ok = true; j++; break; }
        j++;
      }
      if (ok) {
        while (j < n && /[a-z]/i.test(src[j])) j++;
        blank(i, j); i = j;
      } else i++;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === c) { j++; break; }
        if (src[j] === '\n') break;
        j++;
      }
      blank(i, j); i = j;
    } else if (c === '`') {
      /* 模板字面量：${} 内可嵌套模板/字符串，整段抹掉。 */
      let j = i + 1, depth = 0;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (depth === 0 && src[j] === '`') { j++; break; }
        if (src[j] === '$' && src[j + 1] === '{') { depth++; j += 2; continue; }
        if (depth > 0 && src[j] === '{') depth++;
        else if (depth > 0 && src[j] === '}') depth--;
        else if (depth > 0 && (src[j] === '"' || src[j] === "'" || src[j] === '`')) {
          const q = src[j]; j++;
          while (j < n && src[j] !== q) { if (src[j] === '\\') j++; j++; }
        }
        j++;
      }
      blank(i, j); i = j;
    } else i++;
  }
  return out.join('');
}

const IDENT = /[A-Za-z_$][\w$]*/y;

/* 顶层声明扫描：返回 [{name, line}]。 */
function topLevelNames(src) {
  const s = strip(src);
  const names = [];
  const lineAt = (pos) => s.slice(0, pos).split('\n').length;
  let brace = 0, paren = 0, bracket = 0;
  let i = 0;
  const atTop = () => brace === 0 && paren === 0 && bracket === 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '{') brace++;
    else if (c === '}') brace--;
    else if (c === '(') paren++;
    else if (c === ')') paren--;
    else if (c === '[') bracket++;
    else if (c === ']') bracket--;
    else if (atTop() && /[A-Za-z_$]/.test(c)
      && !/[\w$.]/.test(s[i - 1] || '')) {
      IDENT.lastIndex = i;
      const word = IDENT.exec(s)[0];
      const after = i + word.length;
      if (word === 'function' || word === 'class') {
        let j = after;
        while (/\s/.test(s[j] || '')) j++;
        if (s[j] === '*') { j++; while (/\s/.test(s[j] || '')) j++; }
        IDENT.lastIndex = j;
        const m = IDENT.exec(s);
        if (m) names.push({ name: m[0], line: lineAt(i) });
        i = after; continue;
      }
      if (word === 'async' && /^\s+function\b/.test(s.slice(after))) {
        const m = /^\s+function\s*\*?\s*([A-Za-z_$][\w$]*)/.exec(s.slice(after));
        if (m) names.push({ name: m[1], line: lineAt(i) });
        i = after; continue;
      }
      if (word === 'const' || word === 'let' || word === 'var') {
        /* 解析声明符列表到顶层分号：逐个声明符取绑定名（含解构）。 */
        let j = after, dB = 0, dP = 0, dK = 0, segStart = j;
        const flushSeg = (end) => {
          const seg = s.slice(segStart, end).trim();
          const id = /^([A-Za-z_$][\w$]*)/.exec(seg);
          if (id) { names.push({ name: id[1], line: lineAt(i) }); return; }
          if (seg[0] === '{' || seg[0] === '[') {
            const pat = seg.slice(0, seg.indexOf('=') < 0 ? seg.length : seg.indexOf('='));
            for (const t of pat.matchAll(/[A-Za-z_$][\w$]*/g)) {
              const rest = pat.slice(t.index + t[0].length).trimStart();
              if (!rest.startsWith(':')) names.push({ name: t[0], line: lineAt(i) });
            }
          }
        };
        while (j < s.length) {
          const ch = s[j];
          if (ch === '{') dB++; else if (ch === '}') { if (dB === 0) break; dB--; }
          else if (ch === '(') dP++; else if (ch === ')') dP--;
          else if (ch === '[') dK++; else if (ch === ']') dK--;
          else if (dB === 0 && dP === 0 && dK === 0 && ch === ',') { flushSeg(j); segStart = j + 1; }
          else if (dB === 0 && dP === 0 && dK === 0 && ch === ';') { flushSeg(j); j++; break; }
          j++;
        }
        i = j; continue;
      }
      if (word === 'window' || word === 'globalThis') {
        const m = /^\s*\.\s*([A-Za-z_$][\w$]*)\s*=(?![=>])/.exec(s.slice(after));
        if (m) names.push({ name: m[1], line: lineAt(i) });
        i = after; continue;
      }
      /* 裸赋值全局：语句首 name = （排除 ==、=>、<= 等） */
      const prev = s.slice(0, i).trimEnd().slice(-1);
      if ((prev === '' || prev === ';' || prev === '}' || prev === '{')
        && /^\s*=(?![=>])/.test(s.slice(after))) {
        names.push({ name: word, line: lineAt(i), assign: true });
      }
      i = after; continue;
    }
    i++;
  }
  return names;
}

function scanAll() {
  const files = listJs(SB);
  const byName = new Map();      /* 声明（含 window.X=） */
  const assignByName = new Map(); /* 裸赋值全局（语句首 name =） */
  for (const f of files) {
    const src = fs.readFileSync(path.join(SB, f), 'utf8');
    for (const { name, line, assign } of topLevelNames(src)) {
      const map = assign ? assignByName : byName;
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(f + ':' + line);
    }
  }
  return { files, byName, assignByName };
}

test('同名防回归：拼版文件顶层全局名无重复（同名后定义静默覆盖先定义）', () => {
  const { files, byName, assignByName } = scanAll();
  /* 防空转：扫描范围与名字量级须与 v2.82 实测同量级（76 文件、数千名），
   * 扫描器若因语法变化失效，这里先红而不是假绿。 */
  expect(files.length).toBeGreaterThanOrEqual(70);
  expect(byName.size).toBeGreaterThanOrEqual(4000);
  const dups = [...byName.entries()].filter(([, v]) => v.length > 1)
    .map(([k, v]) => k + ' @ ' + v.join(', '));
  /* 裸赋值：已声明过的名字在别处赋值是正常用法（如各文件头 var X_READY
   * = false、文件尾 X_READY = true，VAL_READY 还跨文件赋值）不算同名；
   * 从未声明、却在多个文件裸赋值造全局，才是互相覆盖。 */
  for (const [k, v] of assignByName) {
    const filesOf = new Set(v.map((x) => x.split(':')[0]));
    if (!byName.has(k) && filesOf.size > 1) dups.push(k + '（裸赋值） @ ' + v.join(', '));
  }
  expect(dups, '顶层全局同名（后定义覆盖先定义，须删副本或改名）:\n' + dups.join('\n')).toEqual([]);
});

test('同名防回归：扫描器自检（合成样本该抓的抓、不该抓的不抓）', () => {
  const names = (src) => topLevelNames(src).filter((x) => !x.assign).map((x) => x.name);
  expect(names('function a() {}\nfunction a() {}')).toEqual(['a', 'a']);
  expect(names('let a = 1, b = 2; const { c, d: e } = x;')).toEqual(['a', 'b', 'c', 'e']);
  expect(names('window.foo = 1;')).toEqual(['foo']);
  /* 函数内局部、字符串/正则/注释里的假声明不算全局 */
  expect(names('function f() { var r = 1; } function g() { var r = 2; }')).toEqual(['f', 'g']);
  expect(names('const s = "function fake() {}"; const re = /"/g;\nfunction real() {}'))
    .toEqual(['s', 're', 'real']);
  expect(names('/* function fake() {} */\nfunction real() {}')).toEqual(['real']);
});

test('同名防回归：排除清单里的文件仍存在（排除理由不悄悄过期）', () => {
  for (const f of EXCLUDE_FILES) {
    expect(fs.existsSync(path.join(SB, f)), f + ' 已不存在，更新排除清单').toBe(true);
  }
});

test('v2.82 已清 6 组点名：各只剩一份活定义', () => {
  const { byName } = scanAll();
  const once = (n) => expect(byName.get(n) || [], n).toHaveLength(1);
  once('custApplyCampaign');      /* 删一期恒 false 桩，真实现自带无参守卫 */
  once('immToastGuard');          /* 界面层桥接 ImmUI 的活入口 */
  once('immFlushToastBuffer');    /* 同上 */
  once('immLogicToastGuard');     /* 逻辑层改名保留 */
  once('immLogicFlushToastBuffer');
  once('leadName');               /* 唯一定义 wb.js，删 appr.js 副本 */
  once('leadRole');
  /* acquire 两个点击回调各自的局部 var r/rDD 不是全局，顶层不得有 r。 */
  expect(byName.get('r') || []).toEqual([]);
});
