/* twin v2.33 · 内控体系建设：流程体检整改 / 权限分离 / 舞弊线索深挖追责。
 * harness 已按 twin 顺序加载 store→hq→wb→talent→expand→appr→cross。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

function fresh(cash = 500000) {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.money.cash = ${cash};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }

test('权限冲突判定：包办放大损失、拆岗真花钱且拦截、并回免费', () => {
  const g = fresh();
  const view = J(g, 'ictrlSeparationView()');
  expect(view.length).toBe(6);
  const unsep = view.filter(p => !p.separated).map(p => p.id).sort();
  expect(unsep).toEqual(['buyAccept', 'contractSeal', 'hirePay', 'stockCount']);
  const exp0 = J(g, 'ictrlFraudExposure()');
  expect(exp0.unseparated).toBe(4);
  expect(exp0.lossMultiplier).toBeCloseTo(1.48, 5);
  expect(exp0.interceptRate).toBeCloseTo(0.13, 5);
  // 渲染/查看不落键，免得挡掉读档
  expect(ev(g, 'GAME.state.cross.ictrl')).toBeUndefined();

  // 包办状态下立案：牵涉钱放大三成半，无拦截
  const c1 = J(g, 'ictrlOpenCase("fraud-related")');
  expect(c1.ok).toBe(true);
  expect(c1.case.baseAmount).toBe(36000);
  expect(c1.case.blocked).toBe(0);
  expect(c1.case.atRisk).toBe(48600);
  expect(J(g, 'ictrlOpenCase("fraud-related")').ok).toBe(false); // 重复立案拒绝

  // 拆岗：真扣 ¥6,000，冲突数与放大倍数随之下降
  const before = cash(g);
  const r = J(g, 'ictrlSetSeparation("contractSeal", true)');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before - 6000);
  expect(r.exposure.unseparated).toBe(3);
  expect(r.exposure.lossMultiplier).toBeCloseTo(1.36, 5);
  expect(J(g, 'ictrlSetSeparation("contractSeal", true)').ok).toBe(false); // 已拆再拆拒绝、不重复扣钱
  expect(cash(g)).toBe(before - 6000);

  // 并回一人免费，冲突回来
  const back = J(g, 'ictrlSetSeparation("contractSeal", false)');
  expect(back.ok).toBe(true);
  expect(back.cost).toBe(0);
  expect(cash(g)).toBe(before - 6000);
  expect(J(g, 'ictrlFraudExposure()').unseparated).toBe(4);
});

test('已分离时立案先拦下四成，现金不够拆岗零副作用', () => {
  const g = fresh();
  expect(J(g, 'ictrlSetSeparation("buyAccept", true)').ok).toBe(true);
  const c = J(g, 'ictrlOpenCase("fraud-price")');
  expect(c.case.blocked).toBe(8560); // 21400 × 40%
  expect(c.case.atRisk).toBe(12840);
  expect(c.case.separatedAtOpen).toBe(true);

  const poor = fresh(1000);
  const r = J(poor, 'ictrlSetSeparation("buyAccept", true)');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(cash(poor)).toBe(1000);
  expect(ev(poor, 'GAME.state.cross.ictrl')).toBeUndefined(); // 拒绝不落键
  expect(J(poor, 'ictrlSeparationView()').find(p => p.id === 'buyAccept').separated).toBe(false);
});

test('流程体检读真实数据，整改花钱花时、验收后风险真降', () => {
  const g = fresh();
  const flows = J(g, 'ictrlProcessView()');
  expect(flows.map(f => f.id)).toEqual(['purchase', 'payment', 'stock', 'hr', 'storecash', 'contract']);
  for (const f of flows) {
    expect(f.score).toBeGreaterThanOrEqual(5);
    expect(f.score).toBeLessThanOrEqual(98);
    expect(['低', '中', '高', '严重']).toContain(f.level);
    expect(f.findings.length).toBeGreaterThan(0);
    expect(f.fixCost).toBe(Math.round((8000 + f.score * 220) / 100) * 100);
  }
  // 采购线带着包办冲突（下单/验收同一人）应被点名
  const purchase = flows.find(f => f.id === 'purchase');
  expect(purchase.unseparated).toEqual(['buyAccept']);

  const before = cash(g);
  const r = J(g, 'ictrlStartFix("purchase")');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before - purchase.fixCost); // 真扣现金
  expect(r.gain).toBe(18);
  expect(J(g, 'ictrlStartFix("purchase")').ok).toBe(false); // 整改中不能重复立项
  expect(cash(g)).toBe(before - purchase.fixCost);

  // 没到期不降风险；到期验收后降满 18 分
  ev(g, `GAME.state.time.day += ${r.days - 1};`);
  expect(J(g, 'ictrlProcessView()').find(f => f.id === 'purchase').score).toBe(purchase.score);
  ev(g, 'GAME.state.time.day += 1;');
  const settled = J(g, 'ictrlTick()');
  expect(settled.fixes.length).toBe(1);
  const after = J(g, 'ictrlProcessView()').find(f => f.id === 'purchase');
  expect(after.score).toBe(purchase.score - 18);
  expect(after.mitigation).toBe(18);
  expect(after.fixDone).toBe(1);
  expect(after.fixGain).toBe(12); // 第二轮降得少些
  expect(J(g, 'ictrlTick()').fixes.length).toBe(0); // 重复结算不重复降

  // 现金不够立项：拒绝且不落键
  const poor = fresh(1000);
  expect(J(poor, 'ictrlStartFix("payment")').reason).toBe('cash');
  expect(cash(poor)).toBe(1000);
  expect(ev(poor, 'GAME.state.cross.ictrl')).toBeUndefined();
});

test('立案深挖追回真账：调查扣钱、查实入账、扣绩效结案、督办销项', () => {
  const g = fresh();
  const clues = J(g, 'ictrlClues()');
  const legacy = clues.filter(c => c.id.startsWith('fraud-'));
  expect(legacy.map(c => c.id)).toEqual(['fraud-price', 'fraud-dup', 'fraud-related']);

  const opened = J(g, 'ictrlOpenCase("fraud-related")').case;
  expect(opened.suspectName).toBeTruthy();
  expect(ev(g, `XTASK.some(t => t.ictrlCaseId === "${opened.id}" && t.owner === "郑丽娟")`)).toBe(true);
  const perfBefore = ev(g, `EMP.find(e => e.id === ${opened.suspectEmpId}).perf`);

  const before = cash(g);
  const inv = J(g, `ictrlStartInvestigation("${opened.id}")`);
  expect(inv.ok).toBe(true);
  expect(inv.cost).toBe(3900); // 48600 × 8% 取整到百
  expect(inv.days).toBe(4);
  expect(cash(g)).toBe(before - 3900);
  expect(J(g, `ictrlStartInvestigation("${opened.id}")`).ok).toBe(false); // 调查中不能再派一轮
  expect(cash(g)).toBe(before - 3900);

  ev(g, `GAME.state.time.day += ${inv.days};`);
  const settled = J(g, 'ictrlTick()');
  expect(settled.cases.length).toBe(1);
  expect(settled.cases[0].outcome).toBe('查实');
  expect(settled.cases[0].recovered).toBe(34020); // 48600 × 70%
  expect(cash(g)).toBe(before - 3900 + 34020); // 追回真入账
  expect(J(g, 'ictrlTick()').cases.length).toBe(0); // 不重复入账
  expect(cash(g)).toBe(before - 3900 + 34020);

  const disc = J(g, `ictrlDiscipline("${opened.id}", "perf")`);
  expect(disc.ok).toBe(true);
  expect(disc.case.status).toBe('已结案');
  expect(ev(g, `EMP.find(e => e.id === ${opened.suspectEmpId}).perf`)).toBe(Math.max(30, perfBefore - 12));
  expect(ev(g, `XTASK.find(t => t.ictrlCaseId === "${opened.id}").pr`)).toBe(100);
  expect(J(g, 'ictrlClues()').some(c => c.id === 'fraud-related')).toBe(false); // 结案线索不再冒
});

test('辞退接花名册；证据弱的查无实据结案不入账', () => {
  const g = fresh();
  const opened = J(g, 'ictrlOpenCase("fraud-price")').case;
  const empId = opened.suspectEmpId;
  expect(ev(g, `EMP.some(e => e.id === ${empId})`)).toBe(true);
  const inv = J(g, `ictrlStartInvestigation("${opened.id}")`);
  ev(g, `GAME.state.time.day += ${inv.days}; ictrlTick();`);
  const kase = J(g, 'ictrlCases()').find(c => c.id === opened.id);
  expect(kase.outcome).toBe('查实'); // 证据 72，包办放大后牵涉 28890，追回七成
  expect(kase.atRisk).toBe(28890);
  expect(kase.recovered).toBe(20223);
  expect(J(g, `ictrlDiscipline("${opened.id}", "dismiss")`).ok).toBe(true);
  expect(ev(g, `EMP.some(e => e.id === ${empId})`)).toBe(false); // 真从花名册移除

  // 证据不足：查无实据，只赔调查费、不入账、照样结案
  const weak = J(g, 'ictrlOpenCase("fraud-dup")').case;
  ev(g, `GAME.state.cross.ictrl.cases.find(c => c.id === "${weak.id}").evidence = 20;`);
  const before = cash(g);
  const inv2 = J(g, `ictrlStartInvestigation("${weak.id}")`);
  ev(g, `GAME.state.time.day += ${inv2.days};`);
  const settled = J(g, 'ictrlTick()');
  expect(settled.cases[0].outcome).toBe('查无实据');
  expect(settled.cases[0].recovered).toBe(0);
  expect(settled.cases[0].status).toBe('已结案');
  expect(cash(g)).toBe(before - inv2.cost);
  expect(J(g, `ictrlDiscipline("${weak.id}", "perf")`).ok).toBe(false); // 已结案不能再处置
});

test('旧档自愈与界面：坏状态修掉、缺省补齐、文案只写游戏里的事', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.ictrl = { seq: "bad", fixes: { purchase: { done: 2, mitigation: 999 }, bogus: { done: 1 } },
    projects: [{ flowId: "nope", status: "整改中" }, null], separations: { buyAccept: true, junk: true },
    cases: [{ id: "x" }, null], handledClues: ["fraud-dup", 42] }; ictrlRestore();`);
  const st = J(g, 'GAME.state.cross.ictrl');
  expect(st.seq).toBe(0);
  expect(st.fixes.purchase.mitigation).toBe(42);
  expect(st.fixes.bogus).toBeUndefined();
  expect(st.projects).toEqual([]);
  expect(st.separations.buyAccept).toBe(true);
  expect(st.separations.payBook).toBe(true); // 缺省补齐
  expect(st.separations.junk).toBeUndefined();
  expect(st.cases).toEqual([]);
  expect(st.handledClues).toEqual(['fraud-dup']);
  expect(J(g, 'ictrlClues()').some(c => c.id === 'fraud-dup')).toBe(false);

  // 旧档没有 ictrl：以存档为准删掉 live 残留，回到缺省
  ev(g, 'ictrlRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.ictrl')).toBeUndefined();
  expect(J(g, 'ictrlFraudExposure()').unseparated).toBe(4);

  const html = ev(g, `var _el = { innerHTML: '', querySelectorAll: () => [] };
    renderInternalControl(_el, null, null); _el.innerHTML;`);
  for (const t of ['内控体系建设', '六条钱路体检', '不该同一个人包办的事', '拆给两个人', '立案调查', '郑丽娟']) {
    expect(html).toContain(t);
  }
  for (const bad of ['模型口径', '内部模型', '状态机', '决策引擎', '规则引擎', '指挥中心', '工作台皮肤', '系数', '权重', '管线']) {
    expect(html, bad).not.toContain(bad);
  }
  expect(ev(g, 'GAME.state.cross.ictrl')).toBeUndefined(); // 渲染不落键
});
