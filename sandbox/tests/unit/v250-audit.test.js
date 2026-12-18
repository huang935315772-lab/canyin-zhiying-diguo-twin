/* v2.50 测试组 D 全面自检：存档兼容终检 + 入口可达性/文案禁令静态守卫。
 * 存档部分沿 save.test.js 范式：harness vm 沙箱加载 sim/twinsave/save（库部分），
 * 内存 storage 注入，跨上下文只传存档 JSON 字符串。
 * 静态守卫只扫 sandbox 源码（排除归档快照 suite.js 与 tests/、node_modules）：
 *  - 界面字符串不得出现文案禁令严格词（代码注释不受限，扫描前剥注释）；
 *  - inline onclick 引用的函数必须有定义（动态拼接 s.go 人工判读，见汇报）；
 *  - 已知未接线项用 test.fails 编码：修好后该用例会变红，提醒删掉 fails 标记。 */
import { test, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8').split('/* v2.5：以下启动尾行')[0];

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
/* 开一局并做若干真实改动后保存，返回存档原文。 */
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

/* ---------------- 存档兼容终检 ---------------- */

test('存档 format 仍为 1：常量、键名、新档 payload 三处一致', () => {
  const g = freshGame();
  expect(ev(g, 'TWIN_SAVE_FORMAT')).toBe(1);
  expect(ev(g, 'TWIN_SAVE_KEY')).toBe('twin_save_v1');
  const { raw } = savedRaw();
  const p = JSON.parse(raw);
  expect(p.format).toBe(1);
  expect(p.savedDay).toBe(219);
  expect(p.game.time.day).toBe(219);
});

test('保存-读档往返：现金/天数/门店/员工/审批/项目/扩张管线关键状态一致，序号接续', () => {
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
});

test('旧档无新域键：删全部后加域键与 sim 税务/五险字段仍可读，核心状态不丢，再存仍 format 1', () => {
  const { raw } = savedRaw();
  const p = JSON.parse(raw);
  /* 模拟老版本存档：后加的域整体不存在（懒种子域 + sim2/evlog + byCity/loans/journal） */
  ['delivery', 'platforms', 'credit', 'bank', 'rivals', 'customers', 'member',
   'dishes', 'capital', 'valuation', 'kitchen', 'crisis', 'immersion', 'acquire',
   'sim2', 'evlog'].forEach(k => delete p.game[k]);
  delete p.game.stores.byCity;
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
  /* 读旧档后再保存：写出的仍是 format 1，且能被第三个上下文读回 */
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

test('极旧档：无 format、无 twin、无 sim，只剩 game 核心域也可读', () => {
  const { raw } = savedRaw();
  const p = JSON.parse(raw);
  delete p.format;
  delete p.gameVersion;
  delete p.twin;
  delete p.sim;
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, 'GAME.state.money.cash')).toBe(12665700 + 50000);
  expect(ev(b, 'GAME.state.time.day')).toBe(219);
  expect(ev(b, 'EMP.length')).toBe(203);
  expect(ev(b, 'APPR.length')).toBe(40);
});

/* ---------------- 静态守卫：文案禁令 / 入口可达性 ---------------- */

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
/* 剥注释保字符串（位置不保，守卫只需逐行判读）。 */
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

test('文案禁令严格词：非归档源码字符串中零命中（注释不受限）', () => {
  const banned = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台皮肤', '由员工属性', '真实业务共同产生',
    '由员工行为', '真实业务触发', '独立工作台'];
  const hits = [];
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach((line, ix) => {
      for (const w of banned) {
        const at = line.indexOf(w);
        if (at >= 0 && /['"`]/.test(line.slice(0, at))) hits.push(`${rel}:${ix + 1} [${w}] ${line.trim().slice(0, 160)}`);
      }
    });
  }
  expect(hits).toEqual([]);
});

test('inline onclick 引用的函数都有定义（动态拼接 s.go 除外，人工判读见汇报）', () => {
  const defined = new Set();
  const called = [];
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) defined.add(m[1]);
    clean.split('\n').forEach((line, ix) => {
      for (const m of line.matchAll(/onclick=\\?"(?:if\(typeof\s+)?([A-Za-z_$][\w$.]*)/g)) {
        called.push({ fn: m[1], at: `${rel}:${ix + 1}` });
      }
    });
  }
  const all = TEXTS.map(t => t.clean).join('\n');
  /* openSheet 只在归档 suite.js 与 twin.html 壳里定义，sandbox 内无定义——
   * rivals 的 s.go 动态按钮靠它，集成组须确认壳里有；此处不算死按钮。
   * GAME.mut.x.y 型 onclick（如 annual.js）查 y 是否在注册对象/赋值里出现。 */
  const missing = called.filter(c => {
    if (c.fn.startsWith('GAME.')) {
      const key = c.fn.split('.').pop();
      return !new RegExp(`(^|[\\s{,])${key}\\s*:|\\.${key}\\s*=`).test(all);
    }
    return !defined.has(c.fn);
  });
  expect(missing).toEqual([]);
});

/* 已知未接线（v2.50 自检发现，协调员修复后删 fails）：
 * 1) replay 回看按钮 data-replay-* 在 sandbox 内无任何点击绑定
 *    （hq.js:784 只插入按钮；replay-ui.js 只产 HTML）。若 twin.html 壳里
 *    已有委托绑定，删本用例即可。
 * 2) 三个跨系统守卫口无人注册，恒走降级分支：
 *    GAME.mut.capital.marketEvent（crisis/crisis.js:1047，危机股价冲击永不落地）、
 *    GAME.sel.qaRecentFail（crisis/crisis.js:511，QA 不合格守卫恒 false）、
 *    GAME.sel.kitchenFoodSafetyStars（bank/bank.js:2726，ESG 食安项恒走健康分回退）。 */
test.fails('已知未接线：资本市场事件口（未上市前不注册，不编假上市）', () => {
  const all = TEXTS.map(t => t.clean).join('\n');
  expect(all).toMatch(/GAME\.mut\.capital\.marketEvent\s*=[^=]/);
});
