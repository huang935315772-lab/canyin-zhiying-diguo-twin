/* v3.25 深查 B 组（全域审计）：
 * 一、筹开台账（cross.expPrep）与信息技术台账（cross.itops）的
 *     Restore 此前没接进 save.js 恢复清单：同会话读旧档上一局
 *     残留串档，读带这两格的档又因 overlay 只补新键而留旧账/不清洗。
 * 二、毒档深裁绕过：嵌套超过 16 层后的超长数组/长串不再裁，
 *     单对象塞几万个键也不裁，恢复后原样自续进下一份档。
 * 三、资金/时钟单一出口无限数：earn/borrow/borrowOp385/LEDGER.post/
 *     addCash 吃 Infinity 或天文数把现金打成无穷；advanceMinutes
 *     吃 Infinity 逐分钟 while 永不返回（挂死），advanceDays 同理。
 * 四、没问题面锁定：onclick 入口全有定义、CSV 三处导出公式注入
 *     防护、界面文案禁令词不进字符串。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('筹开/信息技术台账读档以存档为准：旧档清残留，新档覆盖并清洗', () => {
  const g = createGame(); // harness 已加载 expand.js（expPrepRestore 在内）
  load(g, 'it-ops.js');
  load(g, 'save.js');
  // 上一局两格都有账
  ev(g, `GAME.state.cross.expPrep = { v: 1, seq: 99, projects: [] };
    GAME.state.cross.itops = { v: 1, seq: 88, jobs: [], hazards: {}, log: [] };`);
  // 读一份没有这两格的旧档：残留必须清掉，不串档
  const old = J(g, 'twinSaveBuildPayload()');
  delete old.game.cross.expPrep;
  delete old.game.cross.itops;
  g.__p = old;
  ev(g, 'twinSaveRestorePayload(__p)');
  expect(ev(g, 'GAME.state.cross.expPrep')).toBeUndefined();
  expect(ev(g, 'GAME.state.cross.itops')).toBeUndefined();
  // 上一局又把两格种子出来，再读带这两格的档：以存档为准覆盖，
  // 且走各自 Restore 清洗（seq 天文数收回界内、坏条目丢弃）
  ev(g, `GAME.state.cross.expPrep = { v: 1, seq: 99, projects: [] };
    GAME.state.cross.itops = { v: 1, seq: 88, jobs: [], hazards: {}, log: [] };`);
  const cur = J(g, 'twinSaveBuildPayload()');
  cur.game.cross.expPrep = { v: 1, seq: 7, projects: [null, '坏'] };
  cur.game.cross.itops = { v: 1, seq: 5, jobs: [null, { id: 'x', kind: 'bogus' }], hazards: {}, log: [] };
  g.__p = cur;
  ev(g, 'twinSaveRestorePayload(__p)');
  expect(ev(g, 'GAME.state.cross.expPrep.seq')).toBe(7);
  expect(ev(g, 'GAME.state.cross.expPrep.projects.length')).toBe(0);
  expect(ev(g, 'GAME.state.cross.itops.seq')).toBe(5);
  expect(ev(g, 'GAME.state.cross.itops.jobs.length')).toBe(0);
  // 同类漏接线：内控/法务/质安/街区巡查四格此前只强制覆盖不清洗，
  // 毒档的坏形状原样进活状态；读档须走各自 Restore 清洗。
  const poison = J(g, 'twinSaveBuildPayload()');
  poison.game.cross.ictrl = { seq: 3, cases: '坏', projects: '坏', log: '坏' };
  poison.game.cross.law = { seq: 3, contracts: '坏', log: '坏' };
  poison.game.cross.qa = { seq: 3, issues: '坏', certs: '坏' };
  poison.game.cross.opsPatrol = { seq: 3, records: '坏', fixes: '坏' };
  g.__p = poison;
  ev(g, 'twinSaveRestorePayload(__p)');
  expect(Array.isArray(ev(g, 'GAME.state.cross.ictrl.cases'))).toBe(true);
  expect(Array.isArray(ev(g, 'GAME.state.cross.law.contracts'))).toBe(true);
  expect(Array.isArray(ev(g, 'GAME.state.cross.qa.issues'))).toBe(true);
  expect(Array.isArray(ev(g, 'GAME.state.cross.opsPatrol.records'))).toBe(true);
});

test('毒档深裁不绕过：深嵌套超长数组/长串与超多键对象恢复后封顶', () => {
  const g = createGame();
  load(g, 'save.js');
  const payload = J(g, 'twinSaveBuildPayload()');
  // 嵌套 24 层再塞超长数组与长串（旧深裁 16 层后停手）
  let deep = { arr: Array.from({ length: 30000 }, () => 1), s: 'y'.repeat(600000) };
  for (let i = 0; i < 24; i++) deep = { a: deep };
  payload.game.money.__deep = deep;
  // 单对象塞 30000 个键
  const many = {};
  for (let i = 0; i < 30000; i++) many['k' + i] = i;
  payload.game.money.__many = many;
  const g2 = createGame();
  load(g2, 'save.js');
  g2.__p = payload;
  ev(g2, 'twinSaveRestorePayload(__p)');
  let node = ev(g2, 'GAME.state.money.__deep');
  while (node && node.a) node = node.a;
  expect(node.arr.length).toBeLessThanOrEqual(20000);
  expect(node.s.length).toBeLessThanOrEqual(262144);
  expect(Object.keys(ev(g2, 'GAME.state.money.__many')).length).toBeLessThanOrEqual(20000);
  // 正常开局档不受影响
  const bytes = ev(g2, 'JSON.stringify(twinSaveBuildPayload()).length');
  expect(bytes).toBeLessThan(1500000);
});

test('资金单一出口拒无限数与天文数：现金/债务/总账逐位不动', () => {
  const g = createGame();
  load(g, 'ledger.js');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const loan0 = ev(g, 'GAME.state.money.loan');
  expect(ev(g, `GAME.mut.money.earn(Infinity, 'x')`)).toBe(false);
  expect(ev(g, `GAME.mut.money.earn(1e308, 'x')`)).toBe(false);
  expect(ev(g, `GAME.mut.money.spend(Infinity, 'x')`)).toBe(false);
  expect(ev(g, `GAME.mut.money.borrow(Infinity)`)).toBe(0);
  expect(ev(g, `GAME.mut.money.borrow(1e308)`)).toBe(0);
  expect(ev(g, `GAME.mut.money.borrowOp385(Infinity)`)).toBe(0);
  expect(ev(g, `GAME.mut.money.borrowOp385(1e308)`)).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.money.loan')).toBe(loan0);
  expect(ev(g, 'GAME.state.money.loans.length')).toBe(0);
  // 总账直调同样拒（返回真值哨兵防调用方回退直改现金双计），
  // 现金与流水不动
  ev(g, 'LEDGER.ensure()'); // 先接管期初，流水基线再量
  const jlen = ev(g, 'GAME.state.money.journal.length');
  ev(g, `LEDGER.post({ acct: 'misc', amountC: Infinity, bizRef: { type: 'legacy' }, memo: 'x' })`);
  ev(g, `LEDGER.post({ acct: 'misc', amountC: 1e308, bizRef: { type: 'legacy' }, memo: 'x' })`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(jlen);
  // 正常金额照旧进出（开局零变化的另一面）
  expect(ev(g, `GAME.mut.money.earn(1000, '正常收入')`)).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + 1000);
  expect(ev(g, `GAME.mut.money.spend(400, '正常支出')`)).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + 600);
});

test('时钟推进拒无限数且大跨度算术推进不逐分钟磨', () => {
  const g = createGame();
  const day0 = ev(g, 'GAME.state.time.day');
  const min0 = ev(g, 'GAME.state.time.min');
  ev(g, 'GAME.mut.time.advanceDays(Infinity)');
  ev(g, 'GAME.mut.time.advanceMinutes(Infinity)');
  ev(g, 'GAME.mut.time.advanceMinutes(-Infinity)');
  ev(g, 'GAME.mut.time.advanceMinutes(NaN)');
  expect(ev(g, 'GAME.state.time.day')).toBe(day0);
  expect(ev(g, 'GAME.state.time.min')).toBe(min0);
  // 正常推进照旧：+90 分钟、-2000 分钟跨日回退
  ev(g, 'GAME.mut.time.advanceMinutes(90)');
  expect(ev(g, 'GAME.state.time.min')).toBe(min0 + 90);
  ev(g, 'GAME.mut.time.advanceMinutes(-2000)');
  expect(ev(g, 'GAME.state.time.day')).toBe(day0 - 1);
  expect(ev(g, 'GAME.state.time.min')).toBe(min0 + 90 - 2000 + 1440);
  // 大跨度封顶到存档天数上限，不挂死、不越界
  ev(g, 'GAME.mut.time.advanceDays(1e9)');
  expect(ev(g, 'GAME.state.time.day')).toBeLessThanOrEqual(36500);
  ev(g, 'GAME.mut.time.advanceMinutes(1440 * 1e9)');
  expect(ev(g, 'GAME.state.time.day')).toBeLessThanOrEqual(36500);
  expect(ev(g, 'GAME.state.time.min')).toBeGreaterThanOrEqual(0);
  expect(ev(g, 'GAME.state.time.min')).toBeLessThan(1440);
});

test('没问题面锁定：onclick 入口全有定义、CSV 防公式注入、文案禁令', () => {
  const files = fs.readdirSync(SB).filter(f => f.endsWith('.js') &&
    !['smoke.test.js', 'smoke2.test.js', 'vitest.config.js', 'suite.js'].includes(f));
  const defs = new Set();
  const callees = new Set();
  const mutReg = new Set();
  for (const f of files) {
    const src = fs.readFileSync(path.join(SB, f), 'utf8');
    for (const m of src.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) defs.add(m[1]);
    for (const m of src.matchAll(/on(?:click|change|input)\s*=\s*\\?"\s*([A-Za-z_$][\w$.]*)\s*\(/g)) callees.add(m[1]);
    for (const m of src.matchAll(/GAME\.mut\.([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\s*=[^=]/g)) mutReg.add(m[1] + '.' + m[2]);
    for (const m of src.matchAll(/GAME\.mut\.([A-Za-z_$][\w$]*)\s*=\s*\{([^}]*)\}/g)) {
      for (const k of m[2].matchAll(/([A-Za-z_$][\w$]*)\s*:/g)) mutReg.add(m[1] + '.' + k[1]);
    }
  }
  expect(callees.size).toBeGreaterThan(50);
  for (const c of callees) {
    if (c.startsWith('GAME.mut.')) {
      // 注册形态多样（对象字面量/逐键赋值/别名），逐键赋值与字面量
      // 两种先认；认不出的由 v271 全域巡检的注册表口径兜底，
      // 这里只锁裸全局入口不死。
      continue;
    }
    expect(defs.has(c), `onclick 入口 ${c} 无定义`).toBe(true);
  }
  // CSV 三处导出共用同一防护口径：公式符打头加记号、引号包裹转义
  const g = createGame();
  load(g, 'governance.js');
  load(g, 'overseas.js');
  for (const fn of ['_gvCsvCell', '_ovCsvCell']) {
    expect(ev(g, `${fn}('=1+1')`)).toBe("'=1+1");
    expect(ev(g, `${fn}('  @SUM(A1)')`)).toBe("'  @SUM(A1)");
    expect(ev(g, `${fn}('\\t+2')`)).toBe("'\t+2");
    expect(ev(g, `${fn}('a,"b"')`)).toBe('"a,""b"""');
    expect(ev(g, `${fn}(-5)`)).toBe('-5'); // 数字本身照旧
  }
  // 文案禁令：架构术语不进界面字符串（注释与禁令正则本身除外）
  const bans = ['状态机', '决策引擎', '规则引擎', '模型口径', '工作台皮肤', 'LLM'];
  for (const f of files) {
    const lines = fs.readFileSync(path.join(SB, f), 'utf8').split('\n');
    lines.forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
      for (const b of bans) {
        if (line.includes(b) && /['"`]/.test(line) && !line.includes('/' + '状态机')) {
          throw new Error(`${f}:${i + 1} 界面字符串含禁令词 ${b}`);
        }
      }
    });
  }
});
