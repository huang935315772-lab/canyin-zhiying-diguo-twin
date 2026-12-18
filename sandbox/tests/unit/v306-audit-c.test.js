/* v3.06 C 组（测试+界面巡检）防御式骨架：总部 3D 装修 A 组接口未定，
 * 本文件分两半——
 *  一、与接口无关、现在就能跑的守卫：版本字串唯一定义/格式/存档
 *      格式仍为 1；界面文案实现词禁令全仓扫描（注释豁免）；
 *      裸「第 X 天」存量棘轮（只许减不许增，存量清单见巡检汇报，
 *      清掉一处就把对应上限调低一格，不许靠调高上限过关）。
 *  二、总部装修接口防御用例：接口不存在时整组 skip（不报红、不
 *      假装测过）；A 组接口落地后集成组按 ADAPTER 注释补齐函数名
 *      与状态路径，本组用例自动启用。补齐前若只出现一半接口，
 *      仍整组 skip 并在汇报里点名缺哪个，不许半测。
 * 本文件不改任何业务代码；扫描口径同 v271-audit（同文件集、
 * 同剥注释、suite.js 归档快照除外）。 */
import { test, expect, describe } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function sourceFiles() {
  const out = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', 'tests', '__pycache__', 'build-out'].includes(e.name)) continue;
      const fp = path.join(dir, e.name);
      if (e.isDirectory()) walk(fp);
      else if (e.name.endsWith('.js') &&
        !['smoke.test.js', 'smoke2.test.js', 'vitest.config.js', 'suite.js'].includes(e.name)) out.push(fp);
    }
  })(SB);
  return out.sort();
}
/* 剥注释保字符串（同 v271-audit）。已知局限：正则字面量里带引号时
 * 状态机会短暂错位，注释里偶有实现词可能误报——误报时先人工核
 * 原行是不是注释，是注释就改注释措辞，不放宽扫描。 */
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
const TEXTS = FILES.map(fp => ({
  rel: path.relative(SB, fp),
  raw: fs.readFileSync(fp, 'utf8'),
  clean: stripComments(fs.readFileSync(fp, 'utf8')),
}));

/* ---------------- 一、接口无关守卫 ---------------- */

test('版本字串：sandbox 内唯一定义、格式 vX.YY、存档格式仍为 1', () => {
  /* 升版只改 save.js 这一处定义（+ twin.html 标题/设置页硬编码，
   * 那两处不在 sandbox、由集成组手改，清单见 C 组汇报）。
   * 本用例不断言具体版本号，升 v3.06 前后都应绿；若有人在别处
   * 再硬编码一份版本字串定义，这里立刻报红。 */
  const defs = [];
  for (const { rel, clean } of TEXTS) {
    for (const m of clean.matchAll(/var TWIN_GAME_VERSION\s*=\s*'([^']+)'/g)) defs.push([rel, m[1]]);
  }
  expect(defs).toHaveLength(1);
  expect(defs[0][0]).toBe('save.js');
  expect(defs[0][1]).toMatch(/^v\d+\.\d{2}$/);
  const save = TEXTS.find(t => t.rel === 'save.js').clean;
  expect(save).toMatch(/TWIN_SAVE_FORMAT\s*=\s*1\b/);
});

const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|引擎|算法|瓦片|图层接线|敬请期待/;
test('文案禁令：界面字符串不上屏实现词（注释豁免，全仓扫描）', () => {
  /* 「奖金系数」「数据库与备份」是游戏世界里人事/信息技术中心的
   * 正经说法，不在禁表；禁的是把实现方式说给玩家听的词。
   * 只查引号之后出现的词（字符串里），变量名/注释不算。 */
  expect(TEXTS.length).toBeGreaterThan(50); // 扫描器自检：扫空了先报扫描器坏
  const hits = [];
  for (const { rel, clean } of TEXTS) {
    clean.split('\n').forEach((line, i) => {
      const m = ARCH_WORDS.exec(line);
      if (m && /['"`][^'"]*$/.test(line.slice(0, m.index))) {
        hits.push(`${rel}:${i + 1} 「${m[0]}」 ${line.trim().slice(0, 120)}`);
      }
    });
  }
  expect(hits, hits.join('\n')).toEqual([]);
});

/* 裸「第 X 天」存量棘轮（2026-12-15 C 组巡检基线，口径：
 * 剥注释后 /第 ' + 表达式 + ' 天/ 与 /第' + 表达式 + '天/ 拼接计数）。
 * v3.07 C 组已把 bank/brands/capital/competition/crisis/customer/
 * dish 八个文件清零（具体日子一律走各文件日期小助手写年月日，
 * fmtDate 缺席时按开局日子现算、不再裸报天数；「城里正热第 X 名，
 * 还剩 Y 天」这类序数+时长改序避开误报），故不再列入基线。
 * 基线剩余为相对时长/序数（调研第几天、施工第几天、刚到岗
 * 第几天、期数，合规保留）。
 * 棘轮只守「不新增」：任何文件计数超过基线即红；清理真违规时
 * 同步调低对应上限。新增文件不在表内 = 上限 0。 */
const BARE_DAY_BASELINE = {
  'acquire/acquire.js': 1,
  'employee/emp3-ui.js': 1, 'expand.js': 2, 'founder/founder2.js': 3,
  'kitchen/kitchen.js': 2, 'marketing/abtest.js': 1, 'talent.js': 2,
};
test('裸天数棘轮：各文件「第 X 天」拼接只许减不许增', () => {
  const over = [];
  for (const { rel, clean } of TEXTS) {
    const n = (clean.match(/第 ' \+[\s\S]{0,120}?\+ ' 天/g) || []).length +
      (clean.match(/第'\s*\+[\s\S]{0,60}?\+\s*'天/g) || []).length;
    const cap = BARE_DAY_BASELINE[rel] || 0;
    if (n > cap) over.push(`${rel}: 现 ${n} 处 > 基线 ${cap} 处（新增指具体日子请写年月日，走 fmtDate）`);
  }
  expect(over, over.join('\n')).toEqual([]);
});

/* ---------------- 二、总部 3D 装修接口防御（接口未定先 skip） ----------------
 * 集成组补齐清单（A 组接口落地后照此填，填完本组自动启用）：
 *  1. CANDIDATE_FILES 补 A 组实际文件名（或确认已在候选内）；
 *  2. ADAPTER 五个函数名换成 A 组真实接口名；
 *  3. STATE_PATH 换成总部装修在 GAME.state 里的真实落点
 *     （默认开局应为 undefined 或空，懒种子、不预写）；
 *  4. EFFECT 上下限换成 A 组定的因果封顶（单一出口，防双计）；
 *  5. validItems() 给一套合法摆法、badItems() 给含未知件/重叠/
 *     越界的坏摆法（照 A 组家具目录挑 id）。
 * 在此之前接口探不到 → 整组 skip，汇报里如实写「未启用」。 */
const CANDIDATE_FILES = ['storeops/decor3d.js'];
const ADAPTER = {
  ensure: 'hqDecorEnsure',     // 存档清洗/懒种子：ensure() 洗当前状态
  validate: 'hqDecorValidate', // validate(items) -> { ok, reason }
  metrics: 'hqDecorMetrics',   // metrics(items) -> { cost, ... } 纯函数
  apply: 'hqDecorApply',       // apply(items) -> { ok, charged?, reason? }
  effect: 'hqDecorFactor',     // effect() -> 因果系数（没装修恒 1）
};
const STATE_PATH = 'GAME.state.hqDecor';
const EFFECT_MIN = 0.96, EFFECT_MAX = 1.06;
const validItems = () => null; // 合法摆法在用例内取 hqDecorDefaultLayout()
const badItems = () => [     // TODO 集成组：id 换总部家具目录真实/未知 id
  { uid: 'x1', id: '__不存在的家具__', x: 0, z: 0, rot: 0 },
  { uid: 'x1', id: '__不存在的家具__', x: -99, z: 9999, rot: 45 },
];

function probeHqDecor() {
  const present = CANDIDATE_FILES.filter(f => fs.existsSync(path.join(SB, f)));
  if (!present.length) return { ready: false, why: '候选文件均不存在：' + CANDIDATE_FILES.join(' / ') };
  const g = createGame();
  try {
    for (const f of present) runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  } catch (e) {
    return { ready: false, why: '候选文件加载失败（依赖未齐？）：' + (e && e.message) };
  }
  const missing = Object.values(ADAPTER).filter(fn => ev(g, `typeof ${fn}`) !== 'function');
  if (missing.length) return { ready: false, why: '接口未齐，缺：' + missing.join(' / ') };
  return { ready: true, files: present };
}
const HQ = probeHqDecor();
if (!HQ.ready) console.log('[v306-audit-c] 总部装修接口未就绪，本组 skip：' + HQ.why);

function hqGame() {
  const g = createGame();
  for (const f of HQ.files) runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.sel.cash()');
const stateJson = g => ev(g, `JSON.stringify(${STATE_PATH} === undefined ? null : ${STATE_PATH})`);

describe.skipIf(!HQ.ready)('总部 3D 装修防御（A 组接口落地后启用）', () => {
  test('默认零变化：没装修时不预写状态、因果系数恒 1、现金不动', () => {
    const g = hqGame();
    const before = cash(g);
    expect(ev(g, `${STATE_PATH} === undefined || ${STATE_PATH} === null`)).toBe(true);
    expect(ev(g, `${ADAPTER.effect}()`)).toBe(1);
    ev(g, `${ADAPTER.ensure}()`);
    expect(ev(g, `${ADAPTER.effect}()`)).toBe(1);
    expect(cash(g)).toBe(before);
  });

  test('存档清洗：坏档逐件剔除不抛错、清洗幂等、已付造价不凭空造钱', () => {
    const g = hqGame();
    put(g, '__bad', {
      items: badItems().concat(validItems()),
      appliedCost: 1e12, paidCost: 1e12, metrics: { cost: '天价' }, appliedDay: -5,
    });
    ev(g, `${STATE_PATH} = __bad; ${ADAPTER.ensure}()`);
    const once = stateJson(g);
    ev(g, `${ADAPTER.ensure}()`);
    expect(stateJson(g)).toBe(once); // 幂等：洗第二遍不变
    const st = JSON.parse(once);
    if (st && Array.isArray(st.items)) {
      expect(st.items.every(it => it.id !== '__不存在的家具__')).toBe(true);
      expect(st.items.length).toBeLessThanOrEqual(1000); // 件数封顶
    }
    if (st && typeof st.appliedCost === 'number') {
      expect(Number.isFinite(st.appliedCost)).toBe(true);
      expect(st.appliedCost).toBeGreaterThanOrEqual(0);
    }
    const eff = ev(g, `${ADAPTER.effect}()`);
    expect(Number.isFinite(eff)).toBe(true);
    expect(eff).toBeGreaterThanOrEqual(EFFECT_MIN);
    expect(eff).toBeLessThanOrEqual(EFFECT_MAX);
  });

  test('应用被拒零副作用：坏摆法/现金不够时现金、状态一字不动', () => {
    const g = hqGame();
    ev(g, `${ADAPTER.ensure}()`);
    const snap = stateJson(g), before = cash(g);
    put(g, '__bad', badItems());
    const r1 = J(g, `${ADAPTER.apply}(__bad)`);
    expect(r1.ok).toBe(false);
    expect(r1.reason).toBeTruthy();
    expect(r1.reason).not.toMatch(ARCH_WORDS); // 拒绝话也只说游戏世界的事
    expect(r1.reason).not.toMatch(/第\s*\d+\s*天/);
    expect(cash(g)).toBe(before);
    expect(stateJson(g)).toBe(snap);
    /* 现金压到 0 再应用合法摆法：要花钱就必须整笔拒绝、不半扣 */
    ev(g, 'GAME.state.money.cash = 0;');
    ev(g, '__good = hqDecorDefaultLayout()');
    const cost = J(g, `${ADAPTER.metrics}(__good)`).cost || 0;
    const r2 = J(g, `${ADAPTER.apply}(__good)`);
    /* 默认摆法视为已装好、差额为 0：现金为 0 也应成功且不收费；
     * 若将来口径变化要收费，则必须整笔拒绝零副作用。 */
    if (r2.ok) { expect(r2.charged || 0).toBe(0); expect(cash(g)).toBe(0); }
    else { expect(cash(g)).toBe(0); expect(stateJson(g)).toBe(snap); }
  });

  test('应用成功只扣一次：同摆法再应用不重复收费，因果封顶', () => {
    const g = hqGame();
    ev(g, 'GAME.state.money.cash = 100000000;');
    ev(g, '__good = hqDecorDefaultLayout()');
    const before = cash(g);
    const r1 = J(g, `${ADAPTER.apply}(__good)`);
    expect(r1.ok).toBe(true);
    expect(before - cash(g)).toBe(r1.charged || 0);
    const mid = cash(g);
    const r2 = J(g, `${ADAPTER.apply}(__good)`);
    expect(r2.ok).toBe(true);
    expect(r2.charged || 0).toBe(0); // 已付过的摆法不收第二遍
    expect(cash(g)).toBe(mid);
    const eff = ev(g, `${ADAPTER.effect}()`);
    expect(eff).toBeGreaterThanOrEqual(EFFECT_MIN);
    expect(eff).toBeLessThanOrEqual(EFFECT_MAX);
  });

  test('测算纯函数：metrics/validate 不动现金与状态', () => {
    const g = hqGame();
    ev(g, `${ADAPTER.ensure}()`);
    const snap = stateJson(g), before = cash(g);
    ev(g, '__good = hqDecorDefaultLayout()');
    put(g, '__bad', badItems());
    J(g, `${ADAPTER.metrics}(__good)`);
    expect(J(g, `${ADAPTER.validate}(__bad)`).ok).toBe(false);
    expect(cash(g)).toBe(before);
    expect(stateJson(g)).toBe(snap);
  });
});
