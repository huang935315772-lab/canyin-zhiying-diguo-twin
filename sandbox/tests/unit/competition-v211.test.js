/* twin v2.11 · 对手挖角 / 抢点 / 融资 / 新品（sandbox/competition/rivals.js）模块级深测。
 * 依据：sandbox/v211-scope.md §9.1–9.4。
 * 加载：newmods-harness 的 createGameWithNewMods()（含 store.js 的 GAME 与 rivals.js / dishes.js / capital.js）。
 * 夹具：5 家广州门店（与 competition-invariants.test.js 同款）+ 5 行 BIZ.sites（suite.js 现值）。
 * 员工夹具：seedTalent() + enrichEMP() 后取 EMP[0] 定向改值（意愿 100 的候选人）；
 * rivalRand 用 vm 内重绑定强制（全 0 / 分盐返回），不改源码。
 */
import { test, expect } from 'vitest';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const BIZ_SITES = [
  ['科学城·万达广场店', '科学城商圈', '260 ㎡', '¥86,000', '3.1 万', 28, 91, '14 个月'],
  ['番禺·大学城北亭店', '大学城商圈', '190 ㎡', '¥42,000', '4.6 万', 41, 86, '11 个月'],
  ['白云·嘉禾望岗店', '交通枢纽', '210 ㎡', '¥55,000', '5.2 万', 36, 84, '13 个月'],
  ['海珠·客村丽影店', '客村商圈', '175 ㎡', '¥61,000', '3.8 万', 52, 79, '17 个月'],
  ['荔湾·上下九步行街店', '老城商圈', '150 ㎡', '¥48,000', '6.1 万', 88, 72, '21 个月'],
];
function setup(g) {
  g.BIZ.sites = BIZ_SITES.map(r => r.slice());
  ev(g, `(function(){
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', lat: 23.117, lng: 113.325, health: 90, revenue: 9000, seats: 80 },
      { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', lat: 23.095, lng: 113.317, health: 88, revenue: 7000, seats: 60 },
      { id: 3, name: '行无疆·江南西店', city: '广州', zone: '江南西商圈', kind: '粤菜', lat: 23.095, lng: 113.265, health: 85, revenue: 6000, seats: 70 },
      { id: 4, name: '行无疆·体育西店', city: '广州', zone: '体育西商圈', kind: '茶楼', lat: 23.135, lng: 113.325, health: 82, revenue: 5000, seats: 60 },
      { id: 5, name: '行无疆·远郊店', city: '广州', zone: '科学城', kind: '粉面', lat: 23.217, lng: 113.525, health: 92, revenue: 9999, seats: 80 }
    ];
  })()`);
}
function fresh() { const g = createGameWithNewMods(); setup(g); ev(g, 'rivalState()'); ev(g, 'seedCross()'); return g; }
function tick(g, d) { ev(g, `GAME.state.time.day = ${d}; rivalDayTick(${d})`); }
function tickRange(g, a, b) { for (let d = a; d <= b; d++) tick(g, d); }
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
/* 定向候选人：取 EMP[0] 改值（意愿恒 100，为全场最高，必被优先挑中）。
 * mgr=true 时改为店长（dept 写店名，门店 health 走 stores.list）。返回该员工 id。 */
function seedEmp(g, opts) {
  opts = opts || {};
  const mgr = opts.mgr ? `e.slot = '店长'; e.pos = '店长'; e.dept = '${opts.storeName || '行无疆·广州1店'}';` : '';
  ev(g, `(function(){
    seedTalent(); enrichEMP();
    var e = EMP[0];
    e.status = '在职';
    e.ability = ${opts.ability || 85}; e.perf = ${opts.perf || 90}; e.salary = ${opts.salary || 9000};
    e.satisfaction = ${opts.satisfaction == null ? 30 : opts.satisfaction}; e.stress = ${opts.stress == null ? 90 : opts.stress};
    e.reputation = 50; e.potential = '中';
    e.persona = { extra: 60, con: 60, agree: 60, stable: 60, open: 60 };
    e.workload = 100;
    ${mgr}
  })()`);
  return ev(g, 'EMP[0].id');
}
function stubRand(g, fnSrc) { ev(g, 'rivalRand = ' + fnSrc + ';'); }
function startPoach(g, brandId, day) {
  ev(g, `GAME.state.time.day = ${day || 260}`);
  stubRand(g, 'function(){ return 0; }');
  return J(g, `GAME.mut.rivals.poachStart('${brandId}')`);
}

/* ================= 9.1 挖角 ================= */

test('9.1-1 挖角触发：rivalRand 命中且目标池非空时 poachStart 返回进行中条目，deadline = start + 3，出价 ∈ [1.2, 1.4]，log 有 poach-start', () => {
  const g = fresh();
  const empId = seedEmp(g, {});
  const p = startPoach(g, 'yuechen', 260);
  expect(p).not.toBe(null);
  expect(p.state).toBe('进行中');
  expect(p.empId).toBe(empId);
  expect(p.deadlineDay).toBe(p.startDay + 3);
  expect(p.offerPct).toBeGreaterThanOrEqual(1.2);
  expect(p.offerPct).toBeLessThanOrEqual(1.4);
  expect(p.offerMonthly).toBe(Math.round(p.salaryAtStart * p.offerPct));
  const log = J(g, `rivalState().log.filter(e => e.kind === 'poach-start')`);
  expect(log.length).toBe(1);
  expect(log[0].text).toContain(p.empName);
  expect(log[0].text).toContain('高' + Math.round((p.offerPct - 1) * 100) + '%');
  expect(ev(g, 'EMP[0].poachMark ? EMP[0].poachMark.brandId : null')).toBe('yuechen');
  expect(ev(g, 'EMP[0].poachMark ? EMP[0].poachMark.deadlineDay : null')).toBe(p.deadlineDay);
});

test('9.1-2 挖角闸门：观察期内 / 进行中达 2 条 / 同品牌 30 天内 / 同一人 60 天内 / 现金不足时均返回 null', () => {
  const g = fresh();
  const empId = seedEmp(g, {});
  stubRand(g, 'function(){ return 0; }');
  // ① 观察期内（day 250 < unlock.poach 258）
  ev(g, 'GAME.state.time.day = 250');
  expect(ev(g, `GAME.mut.rivals.poachStart('yuechen')`)).toBe(null);
  // ② 进行中已达 2 条
  ev(g, `GAME.state.time.day = 260; (function(){ var st = rivalState();
    st.poach.push({ id: 'poachX1', brandId: 'weixiansheng', empId: 999001, empName: '甲', storeId: null, offerPct: 1.2, offerMonthly: 10000, salaryAtStart: 8000, state: '进行中', startDay: 260, deadlineDay: 263, tries: 1 });
    st.poach.push({ id: 'poachX2', brandId: 'diandou', empId: 999002, empName: '乙', storeId: null, offerPct: 1.2, offerMonthly: 10000, salaryAtStart: 8000, state: '进行中', startDay: 260, deadlineDay: 263, tries: 1 });
  })()`);
  expect(ev(g, `GAME.mut.rivals.poachStart('yuechen')`)).toBe(null);
  // ③ 同品牌 30 天内第二次（lastPoachDay 250，距今 10 天）
  ev(g, `(function(){ var st = rivalState(); st.poach = []; rivalBrand('yuechen').lastPoachDay = 250; })()`);
  expect(ev(g, `GAME.mut.rivals.poachStart('yuechen')`)).toBe(null);
  // ④ 同一人 60 天内第二次（强制指定该员工，历史 30 天前被挖过）
  ev(g, `(function(){ var st = rivalState(); rivalBrand('yuechen').lastPoachDay = -999;
    st.poach.push({ id: 'poachX3', brandId: 'laoguang', empId: ${empId}, empName: '丙', storeId: null, offerPct: 1.2, offerMonthly: 10000, salaryAtStart: 8000, state: '未挖动', startDay: 230, deadlineDay: 233, tries: 1 });
  })()`);
  expect(ev(g, `GAME.mut.rivals.poachStart('yuechen', { empId: ${empId} })`)).toBe(null);
  // ⑤ 现金不足：接触成本 + 猎头预估（9000×1.2×12×0.15 = 19440，共 24440）> cash 10000
  ev(g, `(function(){ var st = rivalState(); st.poach = []; rivalBrand('yuechen').cash = 10000; })()`);
  expect(ev(g, `GAME.mut.rivals.poachStart('yuechen', { empId: ${empId} })`)).toBe(null);
});

test('9.1-3 结算-挖走：到期日意愿 ≥50 且出价 > 现月薪 ×1.15 时人被挖走、扣猎头成本、log 有 poach-done；店长门店 health −3 且 XTASK 队首有补招', () => {
  const g = fresh();
  const mgrId = seedEmp(g, { mgr: true, storeName: '行无疆·广州1店', ability: 80, perf: 85, salary: 12000 });
  const p = startPoach(g, 'laoguang', 260);
  expect(p).not.toBe(null);
  expect(p.storeId).toBe(1); // 店长按店名找到门店
  const cashBefore = ev(g, `rivalBrand('laoguang').cash`);
  const headhunt = Math.round(p.offerMonthly * 12 * 0.15);
  ev(g, 'GAME.state.time.day = 263');
  const r = J(g, `GAME.mut.rivals.poachResolve('${p.id}')`);
  expect(r.state).toBe('已挖走');
  expect(ev(g, `rivalBrand('laoguang').cash`)).toBe(cashBefore - headhunt);
  expect(ev(g, `EMP.some(e => e.id === ${mgrId})`)).toBe(false); // empLeave 通道已移出花名册
  expect(J(g, `rivalState().log.filter(e => e.kind === 'poach-done')`).length).toBe(1);
  expect(J(g, 'GAME.state.stores.list.find(s => s.id === 1).health')).toBe(87); // 90 − 3
  expect(ev(g, 'XTASK[0].name')).toContain('补招店长');
  expect(ev(g, 'XTASK[0].name')).toContain('离职空缺');
});

test('9.1-4 结算-放弃：决策期内加薪使现月薪 ×1.2×12 > cash×8% 时到期为 poach-giveup，只扣 ¥5,000，员工仍在', () => {
  const g = fresh();
  const empId = seedEmp(g, { salary: 9000 });
  const p = startPoach(g, 'diandou', 260); // 点都德 cash 120 万
  expect(p).not.toBe(null);
  ev(g, 'EMP[0].salary = 20000;'); // 决策期内加薪执行（salary += raiseAmt 的等效结果）
  // 放弃线：20000 × 1.2 × 12 = 288000 > 1200000 × 0.08 = 96000
  const cashBefore = ev(g, `rivalBrand('diandou').cash`);
  ev(g, 'GAME.state.time.day = 263');
  const r = J(g, `GAME.mut.rivals.poachResolve('${p.id}')`);
  expect(r.state).toBe('已放弃');
  expect(ev(g, `rivalBrand('diandou').cash`)).toBe(cashBefore - 5000);
  expect(ev(g, `EMP.some(e => e.id === ${empId})`)).toBe(true);
  expect(ev(g, 'EMP[0].poachMark == null')).toBe(true);
  expect(J(g, `rivalState().log.filter(e => e.kind === 'poach-giveup')`).length).toBe(1);
});

test('9.1-5 结算-未挖动：意愿 67 的员工真实面谈后经 3 天日推进，结算日意愿 <50，到期为 poach-fail（逐日与快进两路一致）；不面谈对照仍为 poach-done', () => {
  // 夹具：意愿 67 的员工（satisfaction 60、stress 42；salary 9000，与 9.1-1 同款）。
  // 意愿算式：(100−60)×0.9 + 42×0.5 + 薪资偏低 15 − 声誉 50×0.1 = 67；出价 9000×1.2=10800 > 9000×1.15，
  // 去留只由意愿定。面谈后意愿 55（仍 >50），翻转靠 3 天决策期漂移完成，不是谈完立刻翻转。
  // 真实面谈 = talent.js data-risk 处理的同一函数 talentTalkRetain（risk 低 / workload −25 / stress −25），
  // 真实日推进 = 每天 lifeDayTick 漂移 + rivalDayTick（263 日 rival 步内结算）。旧版手设 satisfaction=85 /
  // stress=20（面谈永远产生不了的值）已被删除。
  const runDaily = (talk) => {
    const g = fresh();
    const empId = seedEmp(g, { satisfaction: 60, stress: 42, salary: 9000 });
    expect(ev(g, 'computeIntent(EMP[0])')).toBe(67);
    const p = startPoach(g, 'yuechen', 260);
    expect(p).not.toBe(null);
    expect(p.empId).toBe(empId);
    expect(p.offerMonthly).toBeGreaterThan(9000 * 1.15);
    if (talk) {
      expect(ev(g, 'talentTalkRetain(EMP[0])')).toBe(true);
      expect(ev(g, 'EMP[0].risk')).toBe('低');
      expect(ev(g, 'EMP[0].workload')).toBe(80);
      expect(ev(g, 'EMP[0].stress')).toBe(42 - ev(g, 'TALENT_TALK_STRESS_DROP'));
      expect(ev(g, 'computeIntent(EMP[0])')).toBe(55);
    }
    for (let d = 261; d <= 262; d++) { ev(g, `GAME.state.time.day = ${d}`); ev(g, 'lifeDayTick()'); ev(g, `rivalDayTick(${d})`); }
    ev(g, 'GAME.state.time.day = 263');
    ev(g, 'lifeDayTick()');
    const intentAtSettle = ev(g, 'computeIntent(EMP[0])');
    ev(g, 'rivalDayTick(263)');
    return { g, empId, p, intentAtSettle };
  };
  // ① 逐日路：面谈 → 3 天漂移 → 结算翻转为 poach-fail
  const daily = runDaily(true);
  expect(daily.intentAtSettle).toBe(46); // 55 经 3 天漂移（压力每天 −3.6、满意度 60→64）到 46 < 50
  const r = J(daily.g, `rivalState().poach.find(x => x.id === '${daily.p.id}')`);
  expect(r.state).toBe('未挖动');
  const contact = J(daily.g, `rivalState().settleLog.filter(e => e.brandId === 'yuechen' && e.kind === 'poach-contact' && e.day === 263)`);
  expect(contact.length).toBe(1); // 只扣 ¥5,000 接触成本（其余品牌同日结算的接触成本不计入）
  expect(contact[0].amount).toBe(-5000);
  expect(ev(daily.g, `EMP.some(e => e.id === ${daily.empId})`)).toBe(true);
  expect(ev(daily.g, `EMP.find(e => e.id === ${daily.empId}).poachMark == null`)).toBe(true);
  const failLogDaily = J(daily.g, `rivalState().log.filter(e => e.brandId === 'yuechen' && e.kind === 'poach-fail')`);
  expect(failLogDaily.length).toBe(1);
  // ② 快进路：同起点、同面谈，3 天 life 漂移逐日补跑 + 一次 rivalDayTick(263) 补跑，同样翻转为 poach-fail，
  // 且本条挖角条目与 poach-fail 日志与逐日路逐项相等（其余品牌偶发挖角的 picked 人选可能因漂移交错不同，
  // 故不比整条 st.log，只比本条目与本条日志）。
  const g2 = fresh();
  const empId2 = seedEmp(g2, { satisfaction: 60, stress: 42, salary: 9000 });
  const p2 = startPoach(g2, 'yuechen', 260);
  expect(p2.id).toBe(daily.p.id);
  expect(p2.empId).toBe(empId2);
  ev(g2, 'talentTalkRetain(EMP[0])');
  for (let d = 261; d <= 263; d++) { ev(g2, `GAME.state.time.day = ${d}`); ev(g2, 'lifeDayTick()'); }
  ev(g2, 'GAME.state.time.day = 263');
  ev(g2, 'rivalDayTick(263)');
  const r2 = J(g2, `rivalState().poach.find(x => x.id === '${p2.id}')`);
  expect(r2.state).toBe('未挖动');
  expect(JSON.stringify(r2)).toBe(JSON.stringify(r));
  expect(J(g2, `rivalState().log.filter(e => e.brandId === 'yuechen' && e.kind === 'poach-fail')`)).toEqual(failLogDaily);
  expect(ev(g2, `EMP.some(e => e.id === ${empId2})`)).toBe(true);
  // ③ 对照：同条件不面谈，结算前一刻意愿仍 ≥50，到期为 poach-done，人被挖走
  const ctrl = runDaily(false);
  expect(ctrl.intentAtSettle).toBeGreaterThanOrEqual(50);
  const r3 = J(ctrl.g, `rivalState().poach.find(x => x.id === '${ctrl.p.id}')`);
  expect(r3.state).toBe('已挖走');
  expect(ev(ctrl.g, `EMP.some(e => e.id === ${ctrl.empId})`)).toBe(false);
  expect(J(ctrl.g, `rivalState().log.filter(e => e.brandId === 'yuechen' && e.kind === 'poach-done')`).length).toBe(1);
});

test('9.1-6 应对生效：挽留加薪审批执行后 salary += raiseAmt 且 risk=低；进行中挖角时 rivalSuggestions 有 poach 建议、按钮直达员工档案', () => {
  const g = fresh();
  const empId = seedEmp(g, { salary: 9000 });
  ev(g, 'seedAppr()');
  const amt = Math.round(9000 * 0.1); // 900
  ev(g, `(function(){
    var e = EMP[0];
    var ap = newAppr('薪资调整', '人力资源中心', e.name, ${amt} * 12, '薪资调整：' + e.name + ' 加薪 10%', '挽留核心员工');
    ap.empId = e.id; ap.raiseAmt = ${amt};
    globalThis.__apId = ap.id;
  })()`);
  for (let i = 0; i < 10; i++) {
    const st = ev(g, `APPR.find(a => a.id === globalThis.__apId).status`);
    if (st !== '待审批') break;
    ev(g, `apprAct(globalThis.__apId, 'approve')`);
  }
  expect(ev(g, `APPR.find(a => a.id === globalThis.__apId).status`)).toBe('已批准');
  ev(g, 'execAppr(globalThis.__apId)');
  expect(ev(g, 'EMP[0].salary')).toBe(9000 + amt);
  expect(ev(g, 'EMP[0].risk')).toBe('低');
  const p = startPoach(g, 'yuechen', 260);
  expect(p).not.toBe(null);
  const sug = J(g, 'rivalSuggestions()').filter(s => s.btn === '去看员工');
  expect(sug.length).toBe(1);
  expect(sug[0].title).toContain(p.empName);
  expect(sug[0].title).toContain('还剩');
  expect(sug[0].go).toBe('openProfile(' + empId + ')');
});

test('9.1-7 挖角快进一致：逐日推进 10 天与一次快进 10 天，st.poach、st.log、brand.cash 逐项相等', () => {
  const mk = () => { const g = fresh(); seedEmp(g, {}); ev(g, 'GAME.state.time.day = 260'); stubRand(g, 'function(){ return 0; }'); return g; };
  const a = mk(); tickRange(a, 261, 270);
  const b = mk(); ev(b, 'GAME.state.time.day = 270'); ev(b, 'rivalDayTick(270)');
  const snap = (g) => ev(g, `JSON.stringify({ poach: rivalState().poach, log: rivalState().log, cash: rivalState().brands.map(b => b.cash) })`);
  expect(snap(b)).toBe(snap(a));
});

/* ================= 9.2 抢点 ================= */

test('9.2-1 抢点触发：91 分点位静置 15 天后 watchSite 成功，deadline = start + 10，log 有 site-watch；84 分及以下 / 观察期内 / 已有 1 个盯梢时返回 null', () => {
  const g = fresh();
  ev(g, 'GAME.state.time.day = 260');
  stubRand(g, 'function(){ return 0; }');
  const w = J(g, `GAME.mut.rivals.watchSite(0, 'laoguang')`);
  expect(w).not.toBe(null);
  expect(w.state).toBe('盯梢中');
  expect(w.deadlineDay).toBe(w.sinceDay + 10);
  expect(J(g, `rivalState().log.filter(e => e.kind === 'site-watch')`).length).toBe(1);
  expect(ev(g, `GAME.mut.rivals.watchSite(2, 'laoguang')`)).toBe(null); // 84 分
  expect(ev(g, `GAME.mut.rivals.watchSite(4, 'laoguang')`)).toBe(null); // 72 分
  expect(ev(g, `GAME.mut.rivals.watchSite(1, 'yuechen')`)).toBe(null); // 全场已有 1 个盯梢
  const g2 = fresh();
  ev(g2, 'GAME.state.time.day = 250'); // 观察期内（unlock.site = 251）
  stubRand(g2, 'function(){ return 0; }');
  expect(ev(g2, `GAME.mut.rivals.watchSite(0, 'laoguang')`)).toBe(null);
});

test('9.2-2 抢点立项保住：倒计时内 rivalKeepSite 后 state=已保住、log 有 site-lost、siteSeen 重置为当日，15 天内不再被盯', () => {
  const g = fresh();
  ev(g, 'GAME.state.time.day = 260');
  stubRand(g, 'function(){ return 0; }');
  expect(J(g, `GAME.mut.rivals.watchSite(0, 'laoguang')`)).not.toBe(null);
  expect(ev(g, 'rivalKeepSite(0)')).toBe(true);
  expect(ev(g, 'rivalState().siteWatch[0].state')).toBe('已保住');
  expect(J(g, `rivalState().log.filter(e => e.kind === 'site-lost')`).length).toBe(1);
  expect(ev(g, 'rivalState().siteSeen[0]')).toBe(260);
  ev(g, 'GAME.state.time.day = 270'); // 闲置 10 天 < 15
  expect(ev(g, `GAME.mut.rivals.watchSite(0, 'laoguang')`)).toBe(null);
  ev(g, 'GAME.state.time.day = 275'); // 闲置 15 天
  expect(J(g, `GAME.mut.rivals.watchSite(0, 'laoguang')`)).not.toBe(null);
});

test('9.2-3 抢点锁点：lockSite 扣款 = 月租 ×20%、deadlineDay +30；第二次返回 false 不扣款；现金不足返回 false 且 deadlineDay 不变', () => {
  const g = fresh();
  ev(g, 'GAME.state.time.day = 260');
  stubRand(g, 'function(){ return 0; }');
  expect(J(g, `GAME.mut.rivals.watchSite(0, 'laoguang')`)).not.toBe(null);
  const cashBefore = ev(g, 'GAME.state.money.cash');
  const dep = Math.round(86000 * 0.2); // 17200
  expect(ev(g, 'GAME.mut.rivals.lockSite(0)')).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashBefore - dep);
  expect(ev(g, 'rivalState().siteWatch[0].deadlineDay')).toBe(260 + 10 + 30);
  expect(ev(g, 'rivalState().siteWatch[0].lockedUntil')).toBe(260 + 30);
  expect(J(g, `rivalState().log.filter(e => e.kind === 'site-locked')`).length).toBe(1);
  expect(ev(g, 'GAME.mut.rivals.lockSite(0)')).toBe(false); // 每条盯梢仅锁一次
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashBefore - dep);
  // 现金不足：另起一局，盯上后把现金压到定金以下
  const g2 = fresh();
  ev(g2, 'GAME.state.time.day = 260');
  stubRand(g2, 'function(){ return 0; }');
  expect(J(g2, `GAME.mut.rivals.watchSite(0, 'laoguang')`)).not.toBe(null);
  const d0 = ev(g2, 'rivalState().siteWatch[0].deadlineDay');
  ev(g2, 'GAME.state.money.cash = 5000');
  expect(ev(g2, 'GAME.mut.rivals.lockSite(0)')).toBe(false);
  expect(ev(g2, 'rivalState().siteWatch[0].deadlineDay')).toBe(d0);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(5000);
  expect(J(g2, `rivalState().log.filter(e => e.kind === 'site-locked')`)).toEqual([]);
});

test('9.2-4 抢点被拿下：到期无动作时原行被移除、末尾补新行（评分 ∈ [72,84]、字段齐全）、log 有 site-taken、对手在该商圈进入筹备、且绕过 25 天间隔', () => {
  const g = fresh();
  ev(g, 'GAME.state.time.day = 260');
  stubRand(g, 'function(){ return 0; }');
  ev(g, 'rivalState().lastOpenDay = 250;'); // 25 天间隔内（260 − 250 = 10 < 25）
  expect(J(g, `GAME.mut.rivals.watchSite(0, 'laoguang')`)).not.toBe(null);
  expect(ev(g, 'BIZ.sites.length')).toBe(5);
  ev(g, 'GAME.state.time.day = 270'); // deadlineDay 当天
  expect(ev(g, 'GAME.mut.rivals.takeSite(0)')).toBe(true);
  expect(ev(g, 'BIZ.sites.length')).toBe(5); // 移除 1 行、补 1 行
  expect(ev(g, 'BIZ.sites[0][0]')).toBe('番禺·大学城北亭店'); // 原第 1 行顶上来
  const repl = J(g, 'BIZ.sites[4]');
  expect(repl).toEqual(['科学城店', '科学城商圈', '150 ㎡', '¥42,000', '3.1 万', 28, 72, '11 个月']); // rivalRand 全 0 时的确定性补点
  expect(repl[6]).toBeGreaterThanOrEqual(72);
  expect(repl[6]).toBeLessThanOrEqual(84);
  expect(J(g, `rivalState().log.filter(e => e.kind === 'site-taken')`).length).toBe(1);
  const prep = J(g, `rivalState().stores.filter(s => s.brandId === 'laoguang' && s.state === '筹备中')`);
  expect(prep.length).toBe(1);
  expect(prep[0].zone).toBe('科学城商圈');
  expect(prep[0].name).toBe('老广记·科学城·万达广场店');
  expect(ev(g, 'rivalState().lastOpenDay')).toBe(270); // 25 天间隔被绕过（此前为 250）
});

test('9.2-5 抢点快进一致：逐日与快进 10 天，BIZ.sites 行数、补点内容、siteWatch、st.log 逐项相等', () => {
  const mk = () => { const g = fresh(); ev(g, 'GAME.state.time.day = 260'); stubRand(g, 'function(){ return 0; }'); ev(g, `GAME.mut.rivals.watchSite(0, 'laoguang')`); return g; };
  const a = mk(); tickRange(a, 261, 270);
  const b = mk(); ev(b, 'GAME.state.time.day = 270'); ev(b, 'rivalDayTick(270)');
  const snap = (g) => ev(g, `JSON.stringify({ sites: BIZ.sites, watch: rivalState().siteWatch, log: rivalState().log })`);
  expect(snap(b)).toBe(snap(a));
});

/* ================= 9.3 融资 ================= */

function financeFixture(g) {
  // 只留味先生可融：其余三家 cash 抬到 300 万以上
  ev(g, `(function(){ var st = rivalState();
    rivalBrand('yuechen').cash = 3000000;
    rivalBrand('laoguang').cash = 5000000;
    rivalBrand('diandou').cash = 3000000;
    rivalBrand('weixiansheng').cash = 1500000;
    rivalBrand('weixiansheng').nextActDay = 300;
  })()`);
  ev(g, 'GAME.state.time.day = 260');
  // 桩须守 [0,1) 流契约：'fin-amt' 返回 1 会使金额公式 floor(1×1200001) 溢出到 2000001；
  // 用 0.999999 时金额恰为 2000000（800000 + floor(0.999999×1200001) = 2000000）。
  stubRand(g, `function(day, brandId, salt){ if (salt === 'fin') return 0; return 0.999999; }`);
}

test('9.3-1 融资触发：cash < 200 万且冷却期满、rivalRand 命中时融资，brand.cash 增加额 ∈ [80 万, 200 万]，nextActDay ≤ day + 3，settleLog 有 finance 正数条目，log 有 finance', () => {
  const g = fresh();
  financeFixture(g);
  const before = ev(g, `rivalBrand('weixiansheng').cash`);
  ev(g, '_rivalFinanceStep(rivalState(), 260)');
  const after = ev(g, `rivalBrand('weixiansheng').cash`);
  expect(after - before).toBeGreaterThanOrEqual(800000);
  expect(after - before).toBeLessThanOrEqual(2000000);
  expect(ev(g, `rivalBrand('weixiansheng').nextActDay`)).toBeLessThanOrEqual(263);
  const sl = J(g, `rivalState().settleLog.filter(e => e.kind === 'finance')`);
  expect(sl.length).toBe(1);
  expect(sl[0].amount).toBe(after - before);
  const log = J(g, `rivalState().log.filter(e => e.kind === 'finance')`);
  expect(log.length).toBe(1);
  expect(log[0].text).toMatch(/增发新股|发公司债/);
  expect(log[0].text).toContain('¥' + (after - before).toLocaleString());
});

test('9.3-2 融资闸门：cash ≥ 200 万 / 同品牌 60 天内 / 全场 30 天内 / 观察期内均不融资', () => {
  const g = fresh();
  ev(g, 'GAME.state.time.day = 260');
  stubRand(g, `function(day, brandId, salt){ if (salt === 'fin') return 0; return 0.999999; }`);
  // ① 全部 cash ≥ 200 万
  ev(g, `(function(){ rivalState().brands.forEach(function(b){ b.cash = 3000000; }); })()`);
  ev(g, '_rivalFinanceStep(rivalState(), 260)');
  expect(J(g, `rivalState().log.filter(e => e.kind === 'finance')`)).toEqual([]);
  // ② 同品牌 60 天内（lastFinanceDay 230，距今 30 天）
  ev(g, `(function(){ rivalBrand('weixiansheng').cash = 1500000; rivalBrand('weixiansheng').lastFinanceDay = 230; })()`);
  ev(g, '_rivalFinanceStep(rivalState(), 260)');
  expect(J(g, `rivalState().log.filter(e => e.kind === 'finance')`)).toEqual([]);
  // ③ 全场 30 天内（st.lastFinanceDay 240，距今 20 天；品牌冷却已满）
  ev(g, `(function(){ var st = rivalState(); st.lastFinanceDay = 240; rivalBrand('weixiansheng').lastFinanceDay = -999; })()`);
  ev(g, '_rivalFinanceStep(rivalState(), 260)');
  expect(J(g, `rivalState().log.filter(e => e.kind === 'finance')`)).toEqual([]);
  // ④ 观察期内（day 250 < unlock.finance 251）
  ev(g, `GAME.state.time.day = 250; (function(){ rivalState().lastFinanceDay = -999; })()`);
  ev(g, '_rivalFinanceStep(rivalState(), 250)');
  expect(J(g, `rivalState().log.filter(e => e.kind === 'finance')`)).toEqual([]);
});

test('9.3-3 融资隔离：融资后玩家现金、贷款、IPO 状态均不变；对手财报锚（capFinQuarter 营收代理）不受 cash 影响', () => {
  const g = fresh();
  financeFixture(g);
  const cashBefore = ev(g, 'GAME.state.money.cash');
  const loanBefore = ev(g, 'GAME.state.money.loan');
  const loansLen = ev(g, 'GAME.state.money.loans.length');
  const finBefore = J(g, `capFinQuarter(capState(), capState().inst['002902.SZ'], 2026, 3)`);
  expect(ev(g, 'capState().ipo == null')).toBe(true);
  ev(g, '_rivalFinanceStep(rivalState(), 260)');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashBefore);
  expect(ev(g, 'GAME.state.money.loan')).toBe(loanBefore);
  expect(ev(g, 'GAME.state.money.loans.length')).toBe(loansLen);
  expect(ev(g, 'capState().ipo == null')).toBe(true);
  expect(J(g, `capFinQuarter(capState(), capState().inst['002902.SZ'], 2026, 3)`)).toEqual(finBefore);
});

test('9.3-4 融资快进一致：逐日与快进 30 天，brand.cash 与 st.log 中 finance 条数相等', () => {
  const mk = () => { const g = fresh(); ev(g, `rivalBrand('weixiansheng').cash = 1500000;`); ev(g, 'GAME.state.time.day = 251'); stubRand(g, `function(day, brandId, salt){ if (salt === 'fin') return 0; return 0.999999; }`); return g; };
  const a = mk(); tickRange(a, 252, 281);
  const b = mk(); ev(b, 'GAME.state.time.day = 281'); ev(b, 'rivalDayTick(281)');
  expect(ev(b, `rivalBrand('weixiansheng').cash`)).toBe(ev(a, `rivalBrand('weixiansheng').cash`));
  expect(J(b, `rivalState().log.filter(e => e.kind === 'finance').length`)).toBe(J(a, `rivalState().log.filter(e => e.kind === 'finance').length`));
});

/* ================= 9.4 新品 ================= */

function dishFixture(g) {
  ev(g, 'GAME.state.time.day = 260');
  stubRand(g, `function(day, brandId, salt){ if (salt === 'dish') return 0; return 0.5; }`);
  ev(g, '_rivalDishStep(rivalState(), 260)');
}

test('9.4-1 自主上新：触发后 st.dishActive 有 14 天条目，映射品类门店多出 kind:dish 且 factor 0.95，非映射品类无此来源；rivalHits 有对应条目（heat ∈ [6,8]，copiedByUs false）；log 有 dish-launch', () => {
  const g = fresh();
  dishFixture(g);
  const active = J(g, 'rivalState().dishActive');
  expect(active.length).toBe(4); // 四品牌各上一道（rand 0 全命中）
  const yc = active.find(d => d.brandId === 'yuechen');
  expect(yc.endDay - yc.startDay).toBe(13); // 14 天含首尾
  expect(yc.dishName).toBe('豉汁蒸排骨'); // rand 0.5 → 名池下标 1
  // 5 号店（粉面）被粤菜两家（粤陈记 + 老广记）压；2 号店（快餐）被味先生压；1/4 号店不在映射表里
  const parts5 = J(g, 'rivalPressureParts(GAME.sel.storeById(5), 260)').filter(p => p.kind === 'dish');
  expect(parts5.length).toBe(2);
  expect(parts5.every(p => p.factor === 0.95)).toBe(true);
  const parts2 = J(g, 'rivalPressureParts(GAME.sel.storeById(2), 260)').filter(p => p.kind === 'dish');
  expect(parts2.length).toBe(1);
  expect(parts2[0].factor).toBe(0.95);
  expect(J(g, 'rivalPressureParts(GAME.sel.storeById(1), 260)').filter(p => p.kind === 'dish')).toEqual([]);
  expect(J(g, 'rivalPressureParts(GAME.sel.storeById(4), 260)').filter(p => p.kind === 'dish')).toEqual([]);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(5), 260)')).toBeCloseTo(0.95 * 0.95, 12); // 两道新菜同店连乘
  const hits = J(g, 'dishState().rivalHits');
  expect(hits.length).toBe(4);
  expect(hits.every(h => h.heat >= 6 && h.heat <= 8)).toBe(true);
  expect(hits.every(h => h.copiedByUs === false)).toBe(true);
  expect(hits.every(h => h.dishId === null)).toBe(true);
  expect(J(g, `rivalState().log.filter(e => e.kind === 'dish-launch')`).length).toBe(4);
});

test('9.4-2 新品到期：endDay 过后 st.dishActive 清理，压力来源消失，st.log 不新增条目', () => {
  const g = fresh();
  dishFixture(g);
  expect(J(g, 'rivalState().dishActive.length')).toBe(4);
  tick(g, 273); // endDay 当天仍在
  expect(J(g, 'rivalState().dishActive.length')).toBe(4);
  const logAt273 = J(g, 'rivalState().log.length');
  tick(g, 274); // 过 endDay
  expect(J(g, 'rivalState().dishActive')).toEqual([]);
  expect(J(g, 'rivalPressureParts(GAME.sel.storeById(5), 274)').filter(p => p.kind === 'dish')).toEqual([]);
  expect(J(g, 'rivalState().log.length')).toBe(logAt273); // 清理不写 log
});

test('9.4-3 模仿桥接：爆款满 12 天时 dishImitationScan 后 rivals st.log 有且仅有一条 dish-imitate（文本与菜品域 log 逐字一致），dish.imitatedDay 已记，rivalHits 不重复', () => {
  const g = fresh();
  ev(g, `(function(){
    var st = dishState();
    st.library.push({ id: 'dishT1', name: '测试招牌菜', cat: '热菜', price: 38, rating: 4.5, stage: '爆款', hotDay: 248, imitatedDay: null, onDay: 240, projectId: null, source: '自研', limited: false, hist: [], priceChanges: [], rd: null, _hotStreak: 0, _lowStreak: 0, _decayDays: 0, _earlySum: 0, _earlyCnt: 0 });
  })()`);
  ev(g, 'GAME.state.time.day = 260');
  const made = J(g, 'dishImitationScan(dishState(), 260)');
  expect(made.length).toBe(1);
  const rlog = J(g, `rivalState().log.filter(e => e.kind === 'dish-imitate')`);
  expect(rlog.length).toBe(1);
  const dlog = J(g, `dishState().log.filter(e => e.text.indexOf('测试招牌菜') >= 0)`);
  expect(dlog.length).toBe(1);
  expect(rlog[0].text).toBe(dlog[0].text);
  expect(ev(g, `dishById('dishT1').imitatedDay`)).toBe(260);
  expect(J(g, `dishState().rivalHits.filter(h => h.dishId === 'dishT1')`).length).toBe(1);
  ev(g, 'dishImitationScan(dishState(), 261)'); // 再跑一次：已记 imitatedDay，不重复
  expect(J(g, `rivalState().log.filter(e => e.kind === 'dish-imitate')`).length).toBe(1);
  expect(J(g, `dishState().rivalHits.filter(h => h.dishId === 'dishT1')`).length).toBe(1);
});

test('9.4-4 口碑隔离：新菜进行期间 customers 域 rep / pending 无新增条目（只走需求侧压力）', () => {
  const g = fresh();
  const snapCust = () => ev(g, `(function(){
    var c = null;
    try { c = (typeof custState === 'function') ? custState() : (GAME.state.customers || null); } catch (e) { c = null; }
    if (!c) return JSON.stringify({ rep: 0, pending: 0 });
    return JSON.stringify({ rep: Object.keys(c.rep || {}).length, pending: Array.isArray(c.pending) ? c.pending.length : 0 });
  })()`);
  const before = snapCust();
  dishFixture(g);
  expect(J(g, 'rivalState().dishActive.length')).toBe(4);
  expect(snapCust()).toBe(before);
});

test('9.4-5 跟学：rivalHits 新菜可跟学，立项预算/周期符合 70%/60%，跟学品质上限 −8（DISH_FOLLOW_Q_CAP）', () => {
  const g = fresh();
  // 跟学要研发组（dishSeedTeam 从 EMP 挑人）与食材行（跟学配方缺省「大米（东北）」）就绪
  ev(g, 'seedTalent(); enrichEMP();');
  ev(g, `GAME.state.inventory.items = [['大米（东北）','100 斤','10 斤'],['五花肉（冷鲜）','100 斤','10 斤'],['青菜（时令）','100 斤','10 斤'],['鸡蛋','100 个','10 个'],['食用油（大豆）','100 升','10 升'],['辣椒（干）','10 斤','1 斤'],['花椒','10 斤','1 斤'],['鸡精/调味包','100 包','10 包'],['面粉（高筋）','100 斤','10 斤'],['冻品虾仁','100 斤','10 斤']];`);
  ev(g, 'dishState();');
  dishFixture(g);
  const hit = J(g, 'dishState().rivalHits[0]');
  ev(g, 'GAME.state.time.day = 262'); // 情报滞后 2 天后才可跟学
  const dish = J(g, `dishFollowRival('${hit.id}')`);
  expect(dish).not.toBe(null);
  expect(dish.source).toBe('跟学');
  expect(J(g, 'dishState().rivalHits[0].copiedByUs')).toBe(true);
  // 同档自研对照：同一配方 / 价格 / 难度 / 预算档，自研立项的预算与周期
  const self = J(g, `dishStartResearch({ name: '对照菜', cat: '热菜', mainInv: '大米（东北）', recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 32, difficulty: 2, budgetTier: 'standard', source: '自研' })`);
  expect(dish.rd.budget).toBe(Math.round(self.rd.budget * 0.7 / 100) * 100);
  expect(dish.rd.cycleDays).toBe(Math.max(6, Math.round(self.rd.cycleDays * 0.6)));
  expect(ev(g, 'DISH_FOLLOW_Q_CAP')).toBe(-8); // 定格时 dishFinishResearch 按此扣帽
  expect(ev(g, `dishFollowRival('${hit.id}')`)).toBe(null); // 一道对手菜只学一次
});

test('9.4-6 新品快进一致：逐日与快进 20 天，st.dishActive、rivalHits、st.log 逐项相等', () => {
  const mk = () => { const g = fresh(); ev(g, 'GAME.state.time.day = 244'); stubRand(g, `function(day, brandId, salt){ if (salt === 'dish') return 0; return 0.5; }`); return g; };
  const a = mk(); tickRange(a, 245, 264);
  const b = mk(); ev(b, 'GAME.state.time.day = 264'); ev(b, 'rivalDayTick(264)');
  const snap = (g) => ev(g, `JSON.stringify({ dish: rivalState().dishActive, hits: dishState().rivalHits, log: rivalState().log })`);
  expect(snap(b)).toBe(snap(a));
});
