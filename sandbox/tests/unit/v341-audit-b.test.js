/* v3.41 深查 B 组（全域）回归，先红后绿：
 * 一、存档：format 1、v3.38–3.40 九格读旧档清残留、原型键
 *     深剥；但 cross 未登记子键同会话读旧档不清除（串档）。
 * 二、时钟：advanceDays/Minutes 拒无限数已守；但 gDay/gMin/
 *     speed 直写口无界（天文日/分钟/倍速原样落状态）。
 * 三、补跑封顶：capops/groupfin/scfinance/riskmgmt 四域日界
 *     while 补跑无 370 天窗、无 36500 目标封顶，毒档
 *     lastTickDay 为负天文数时逐日磨、目标日可越存档上限。
 * 四、来客残差：v3.39 设备大检修/食安自查那一截
 *     （equipsafe339）没登记残差指纹——明天生效的轮次若
 *     今天已预读明天需求，安排后明天需求仍吃旧缓存，
 *     聚合/展示涨、自家门店不涨。竞品拖累（rivalsent338）
 *     已登记；区域营销预算本身不招客、无来客截，不登记。
 * 五、部门办事速度：组织各截合并封顶 ±5% 锁定；但
 *     deptEffLive 回退链漏了组织管理页那一截
 *     （orgPageSpeedFactor），只有那一截在场时办事快慢
 *     进不了部门效率。
 * 六、CSV：三处导出防公式注入已守；但零宽/控制字符/
 *     全角等号打头未防。
 * 七、没问题面锁定：残差总封顶、打包台帮厨补货回访
 *     设备食安合算 2%/与宏观一成、死按钮（onclick 入口+
 *     九卡挂载接线）、新卡文案禁令、开局只看不落键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const S = 'GAME.state.stores.list[0]';

function trafficGame(extra = []) {
  const g = createGame();
  for (const f of ['storeops/storeops.js', 'customer/cust2.js', 'pop-ops.js',
    'pop-env-ops.js', 'pop-social-ops.js', 'pop-flow-ops.js', 'macro-ops.js',
    'patrol-ops.js', 'store-order-ops.js', 'kitchen-queue-ops.js',
    'queue-care-ops.js', 'marketing/abtest.js', 'groupbuy-ops.js',
    'expiry-ops.js', 'marketing-ledger-ops.js', 'mkt-funnel-ops.js',
    ...extra]) load(g, f);
  ev(g, `GAME.state.money.cash = 9000000;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      zone: '客村', kind: '粤菜', seats: 80, staff: 16, health: 62,
      revenue: 9000, rating: 4.0, status: '营业中' }];
    GAME.state.stores.total = 1;`);
  put(g, 'confirm', () => true);
  return g;
}

test('存档：format 1、九格串档清残留、原型键深剥、未登记 cross 子键不串档', () => {
  const g = createGame();
  load(g, 'save.js');
  const keys = ['orgpage338', 'margin338', 'rivalsent338', 'orgdyn339',
    'equipsafe339', 'founderview339', 'orgloop340', 'mainteg340',
    'mktregion340'];
  ev(g, keys.map(k => `GAME.state.cross.${k} = { v: 1, seq: 9, log: [] };`).join(''));
  ev(g, 'GAME.state.cross.zzzFuture341 = { v: 1, seq: 9, log: [] };');
  const payload = J(g, 'twinSaveBuildPayload()');
  expect(payload.format).toBe(1);
  for (const k of keys) expect(payload.game.cross[k]).toBeTruthy();
  const old = JSON.parse(JSON.stringify(payload));
  for (const k of [...keys, 'zzzFuture341']) {
    delete old.game.cross[k];
    if (old.twin && old.twin.cross) delete old.twin.cross[k];
  }
  g.__old = old;
  ev(g, 'twinSaveRestorePayload(__old)');
  for (const k of keys) {
    expect(ev(g, `GAME.state.cross.${k}`), `${k} 串档`).toBeUndefined();
  }
  // 未登记子键同理：旧档没有这一格，上一局的残留不得带进这一局
  expect(ev(g, 'GAME.state.cross.zzzFuture341')).toBeUndefined();

  // 原型键任意深度（含数组元素、constructor.prototype）深剥
  const poison = J(g, 'twinSaveBuildPayload()');
  poison.game.cross = JSON.parse('{"__proto__":{"polluted":1},' +
    '"orgpage338":{"seq":1,"rounds":[{"__proto__":{"x":1}},' +
    '{"constructor":{"prototype":{"y":1}}}],"log":[]}}');
  g.__poison = poison;
  ev(g, 'twinSaveRestorePayload(__poison)');
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'JSON.stringify(twinSaveBuildPayload())' +
    '.includes("__proto__")')).toBe(false);
  expect(ev(g, 'JSON.stringify(twinSaveBuildPayload())' +
    '.includes("constructor")')).toBe(false);
});

test('时钟：快进拒无限数，直写口同样封顶', () => {
  const g = createGame();
  expect(ev(g, 'GAME.mut.time.advanceDays(Infinity)')).toBe(214);
  expect(ev(g, 'GAME.mut.time.advanceMinutes(Infinity)')).toBe(214);
  expect(ev(g, 'GAME.mut.time.advanceDays(1e9)')).toBe(36500);
  ev(g, 'GAME.state.time.day = 214; GAME.state.time.min = 630;');
  ev(g, 'gDay = 1000000000;');
  expect(ev(g, 'GAME.state.time.day')).toBeLessThanOrEqual(36500);
  ev(g, 'gDay = -50;');
  expect(ev(g, 'GAME.state.time.day')).toBeGreaterThanOrEqual(1);
  ev(g, 'gMin = 100000;');
  expect(ev(g, 'GAME.state.time.min')).toBeLessThanOrEqual(1439);
  ev(g, 'gMin = -100;');
  expect(ev(g, 'GAME.state.time.min')).toBeGreaterThanOrEqual(0);
  ev(g, 'speed = 999;');
  expect(ev(g, 'GAME.state.time.speed')).toBeLessThanOrEqual(4);
  ev(g, 'speed = -2;');
  expect(ev(g, 'GAME.state.time.speed')).toBeGreaterThanOrEqual(0);
  // 正常直写不受影响
  ev(g, 'gDay = 215; gMin = 700; speed = 2;');
  expect(J(g, '[GAME.state.time.day, GAME.state.time.min, GAME.state.time.speed]'))
    .toEqual([215, 700, 2]);
});

test('补跑封顶：四域日界目标不越 36500、补跑窗至多 370 天', () => {
  const domains = [
    ['capops.js', 'capops', 'capopsV255Tick'],
    ['groupfin.js', 'groupfin', 'groupfinV257Tick'],
    ['scfinance.js', 'scfinance', 'scfinanceV254Tick'],
    ['riskmgmt.js', 'riskmgmt', 'riskmgmtV255Tick'],
  ];
  for (const [file, key, tick] of domains) {
    const g = createGame();
    load(g, file);
    ev(g, `GAME.state.${key} = { lastTickDay: 214, lastDay: 214, seq: 0, log: [] };`);
    ev(g, `${tick}(100000)`);
    expect(ev(g, `GAME.state.${key}.lastTickDay`), `${key} 目标封顶`)
      .toBeLessThanOrEqual(36500);
    // 毒档基线为负天文数：补跑窗封顶后仍能收尾到今天
    const g2 = createGame();
    load(g2, file);
    ev(g2, `GAME.state.${key} = { lastTickDay: -100000, lastDay: 214, seq: 0, log: [] };`);
    ev(g2, `${tick}(214)`);
    expect(ev(g2, `GAME.state.${key}.lastTickDay`), `${key} 毒基线收尾`).toBe(214);
  }
});

test('来客残差：设备大检修安排后，明天需求当天就咬合（指纹登记）', () => {
  const g = trafficGame(['equip-ops.js', 'order-review-ops.js',
    'store-equipsafe-ops.js']);
  expect(ev(g, `custDemandBase(${S}, 214)`)).toBe(360);
  // 明天需求先被预读过（残差缓存已 settled）
  expect(ev(g, `custDemandBase(${S}, 215)`)).toBe(360);
  const r = J(g, `equipSafe339Arrange(1, 'overhaul', { founderConfirmed: true })`);
  expect(r.ok).toBe(true);
  const opsF = ev(g, `storeOpsTrafficFactor(${S}, 215)`);
  expect(opsF).toBeGreaterThan(1.001); // 明天起管用，聚合/展示路已涨
  // 自家门店明天需求同乘这一截，不吃安排前的旧缓存
  expect(ev(g, `custDemandBase(${S}, 215)`)).toBeCloseTo(360 * opsF, 0);
  // 指纹清单登记了 v3.38 竞品拖累与 v3.39 设备食安两截
  const keys = J(g, '_CUST2_RESID_CROSS_KEYS');
  expect(keys).toContain('rivalsent338');
  expect(keys).toContain('equipsafe339');
});

test('来客残差总封顶与合算封顶锁定', () => {
  const g = trafficGame(['order-inv-ops.js', 'order-review-ops.js',
    'equip-ops.js', 'store-equipsafe-ops.js']);
  ev(g, `macroOpsTick(214);
    GAME.state.cross.macroops327.indicators.confidence = 112;
    GAME.state.cross.macroops327.indicators.income = 9;
    GAME.state.cross.storeorder328 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'o1', storeId: 1, day: 213, startDay: 214, endDay: 217,
        cost: 1, bonus: 0.02, endedLogged: false }],
      cooldowns: {}, stats: { arranged: 1, spent: 1 }, log: [] };
    GAME.state.cross.kitchen331 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'k1', storeId: 1, day: 213, startDay: 214, endDay: 218,
        cost: 1, bonus: 0.015, endedLogged: false }],
      cooldowns: {}, stats: { arranged: 1, spent: 1 }, log: [] };
    GAME.state.cross.orderreview336 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'r1', storeId: 1, day: 213, startDay: 214, endDay: 217,
        cost: 1, bonus: 0.006, endedLogged: false }],
      cooldowns: {}, stats: {}, log: [] };
    GAME.state.cross.equipsafe339 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'e1', storeId: 1, day: 213, kind: 'overhaul',
        startDay: 214, endDay: 220, cost: 1, bonus: 0.006,
        endedLogged: false }],
      cooldowns: {}, stats: {}, log: [] };`);
  // 打包台+帮厨+回访+设备食安合算守 +2%，与宏观守一成
  const packEtc = ev(g, `storeOrderTrafficFactor(${S}, 214) *
    kitchen331TrafficFactor(${S}, 214) *
    orderReview336TrafficFactor(${S}, 214) *
    equipSafe339TrafficFactor(${S}, 214)`);
  expect(packEtc).toBeLessThanOrEqual(1.02);
  expect(ev(g, 'macroDemandFactor()') * packEtc).toBeLessThanOrEqual(1.10);
  // 残差总封顶：需求基数不越 360×1.45、不跌破 360×0.75
  const demand = ev(g, `custDemandBase(${S}, 214)`);
  expect(demand).toBeLessThanOrEqual(360 * 1.45);
  expect(demand).toBeGreaterThanOrEqual(360 * 0.75);
});

test('部门办事速度：组织各截合算封顶 ±5%，回退链含组织管理页一截', () => {
  const g = createGame();
  for (const f of ['org-align-ops.js', 'org-exec-ops.js',
    'org-region-ops.js', 'org-staff-ops.js', 'org-page-ops.js',
    'org-dynamic-ops.js', 'org-loop-ops.js']) load(g, f);
  ev(g, 'seedTalent(); seedAppr(); GAME.state.money.cash = 9000000;');
  put(g, 'confirm', () => true);
  // 开局恒一
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBe(1);
  // 前几截已顶到上限时，后面再办盘点/会议也越不过 +5%
  ev(g, 'orgExecSpeedFactor = function () { return 1.05; };');
  expect(J(g, 'orgPageAudit({ founderConfirmed: true })').ok).toBe(true);
  expect(ev(g, `orgPageSpeedFactor('ops')`)).toBeLessThanOrEqual(1.05);
  expect(ev(g, `orgDynSpeedFactor('ops')`)).toBeLessThanOrEqual(1.05);
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBeLessThanOrEqual(1.05);
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBeGreaterThanOrEqual(0.95);
  ev(g, 'orgExecSpeedFactor = function () { return 0.95; };');
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBeGreaterThanOrEqual(0.95);
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBeLessThanOrEqual(1.05);

  // 回退链：只有组织管理页一截在场时，部门效率也要吃到它
  const g2 = createGame();
  const dept = J(g2, '({ id: DEPTS[0].id, eff: DEPTS[0].eff })');
  expect(ev(g2, 'deptEffLive(DEPTS[0])')).toBe(dept.eff);
  ev(g2, 'orgPageSpeedFactor = function () { return 1.05; };');
  expect(ev(g2, 'deptEffLive(DEPTS[0])'))
    .toBe(Math.min(98, Math.round(dept.eff * 1.05)));
});

test('死按钮全域：onclick 入口有定义、九张新卡挂载接线在', () => {
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === 'tests') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.js')) files.push(p);
    }
  };
  walk(SB);
  const defs = new Set(); const callees = new Set();
  const texts = new Map();
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    texts.set(path.relative(SB, f), src);
    for (const m of src.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) defs.add(m[1]);
    for (const m of src.matchAll(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function|\()/g)) defs.add(m[1]);
    for (const m of src.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)) defs.add(m[1]);
    for (const m of src.matchAll(/on(?:click|change|input)\s*=\s*\\?"\s*(?:return\s+)?([A-Za-z_$][\w$.]*)\s*\(/g)) callees.add(m[1]);
  }
  expect(callees.size).toBeGreaterThan(50);
  for (const c of callees) {
    if (c.includes('.') || c === 'if') continue;
    expect(defs.has(c), `onclick 入口 ${c} 无定义`).toBe(true);
  }
  // v3.38–3.40 九卡：挂载/卡面接线至少一处在宿主文件里
  const mounts = [
    ['orgPageMount', 'hq.js'], ['marginMount', 'capital/capital.js'],
    ['rivalSent338CardHTML', 'marketing/abtest.js'],
    ['orgDynMount', 'hq.js'], ['equipSafe339Mount', 'hq.js'],
    ['founderViewMount', 'capital/capital.js'],
    ['orgLoopMount', 'hq.js'], ['maIntegMount', 'capital/capital.js'],
    ['mktRegionCardHTML', 'marketing/abtest.js'],
  ];
  for (const [fn, host] of mounts) {
    expect(texts.get(host).includes(fn), `${fn} 未接进 ${host}`).toBe(true);
  }
  // 九卡日界/读档接线（无日界的两摊除外：并购整合、区域营销）
  const sim = texts.get('sim.js'); const save = texts.get('save.js');
  for (const fn of ['orgPageTick', 'marginTick', 'rivalSent338Tick',
    'orgDynTick', 'equipSafe339Tick', 'founderViewTick', 'orgLoopTick']) {
    expect(sim.includes(`${fn}(day)`), `${fn} 应在 sim 日界`).toBe(true);
  }
  for (const k of ['orgpage338', 'margin338', 'rivalsent338', 'orgdyn339',
    'equipsafe339', 'founderview339', 'orgloop340', 'mainteg340',
    'mktregion340']) {
    expect(save.includes(`'${k}'`), `${k} 应在 save 恢复清单`).toBe(true);
  }
});

test('CSV 注入：三处导出防公式打头，含不可见字符与全角等号', () => {
  const g = createGame();
  load(g, 'governance.js'); load(g, 'overseas.js');
  load(g, 'founder/founder2.js');
  for (const fn of ['_gvCsvCell', '_ovCsvCell', '_fdr2CsvCell']) {
    expect(ev(g, `${fn}('=1+1')`)).toBe("'=1+1");
    expect(ev(g, `${fn}('\\t=1+1')`)).toBe("'\t=1+1");
    expect(ev(g, `${fn}('\\u200b=1+1')`)).toBe("'\u200b=1+1");
    expect(ev(g, `${fn}('\\x01=1+1')`)).toBe("'\x01=1+1");
    expect(ev(g, `${fn}('＝1+1')`)).toBe("'＝1+1");
    expect(ev(g, `${fn}('正常文字')`)).toBe('正常文字');
    expect(ev(g, `${fn}(-5)`)).toBe('-5'); // 数字本身照旧
  }
});

test('文案禁令：九张新卡界面字符串不摆实现说法', () => {
  const banned = ['引擎', '模型', '状态机', 'LLM', '系数', '单一出口',
    '工作台皮肤', '指挥中心', '模型口径', '内部模型', '残差',
    '指纹', '落键', '懒种子', '串档', '毒档', '补跑', '未接上',
    '未接入', '系统口径', '三层架构', '决策引擎', '规则引擎'];
  const files = ['org-page-ops.js', 'margin-ops.js',
    'rival-sentiment-ops.js', 'org-dynamic-ops.js',
    'store-equipsafe-ops.js', 'founder-view-ops.js',
    'org-loop-ops.js', 'ma-integrate-ops.js', 'mkt-region-ops.js'];
  for (const f of files) {
    const src = fs.readFileSync(path.join(SB, f), 'utf8');
    src.split('\n').forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
      for (const m of line.matchAll(/'([^']*[\u4e00-\u9fff][^']*)'/g)) {
        for (const b of banned) {
          if (m[1].includes(b)) {
            throw new Error(`${f}:${i + 1} 界面字符串含「${b}」：${m[1].slice(0, 60)}`);
          }
        }
      }
    });
  }
});

test('开局零变化：组织链只看不落键、一分不动', () => {
  const g = createGame();
  for (const f of ['org-align-ops.js', 'org-exec-ops.js',
    'org-region-ops.js', 'org-staff-ops.js', 'org-page-ops.js',
    'org-dynamic-ops.js', 'org-loop-ops.js']) load(g, f);
  ev(g, 'seedTalent(); seedAppr();');
  const snap = () => J(g, `({ cash: GAME.state.money.cash,
    cross: GAME.state.cross })`);
  const before = snap();
  expect(J(g, 'orgPageView()').engaged).toBe(false);
  expect(J(g, 'orgDynView()').engaged).toBe(false);
  expect(J(g, 'orgLoopView()').engaged).toBe(false);
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBe(1);
  expect(J(g, 'orgPageKpis()').length).toBe(4);
  expect(J(g, 'orgDynKpis()').length).toBe(4);
  expect(J(g, 'orgLoopKpis()').length).toBe(4);
  expect(snap()).toEqual(before);
});
