/* v2.16 公共记录公示期满自动流转（credit.js）。
 * 桩法（按 credit-invariants.test.js 模式）：fresh()（createGameWithNewMods() +
 * creditState()）、setDay（直接写 GAME.state.time.day，不发 'time' 事件）、
 * tick（setDay + creditDaily）、adv（GAME.mut.time.advanceDays，发事件、走订阅）。
 * C6 说明：逐日与一次快进两局的「公示期满」流水 day 天生不等——ledger day 取
 * 执行日（§2.3(a)，快进落点日、不回填），故两局流水 day 分别断言为设计值
 * （逐日 [330, 480]、快进 [480, 480]）；自然错峰到期下两局 cached tier 均为 0、
 * status 全等、笔数相等，才是本流转的一致性判据（见 C6 内注释）。
 * 跑法：cd sandbox && npx vitest run tests/unit/v216-credit-expiry.test.js */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { createGameWithNewMods } from './newmods-harness.js';
import { createGame, ev, put } from './harness.js';

function fresh() {
  const g = createGameWithNewMods();
  ev(g, 'creditState()');
  return g;
}
function setDay(g, d) { ev(g, 'GAME.state.time.day = ' + d); }
function tick(g, d) { setDay(g, d); ev(g, 'creditDaily(' + d + ')'); }
function adv(g, n) { ev(g, 'GAME.mut.time.advanceDays(' + n + ')'); }
function snap(g) { return JSON.parse(ev(g, 'JSON.stringify(GAME.state.credit)')); }
function pub(g, id) { return JSON.parse(ev(g, `JSON.stringify(GAME.state.credit.public.find(p => p.id === '${id}'))`)); }
function tierOf(g) { return ev(g, 'GAME.sel.creditTier()'); }
function pubActive(g) { return JSON.parse(ev(g, 'JSON.stringify(GAME.sel.creditPublicActive())')); }
function expiryLedgers(g) { return snap(g).ledger.filter(e => e.kind === '公示期满'); }
function addPub(g, kind, title, opts) {
  return ev(g, `creditAddPublic('${kind}', '${title}', ${JSON.stringify(opts || {})})`);
}

test('C1 到期当天翻转（A 路）', () => {
  const g = fresh();
  setDay(g, 300);
  const rec = addPub(g, '食安处罚', '轻微已履行记录', { level: '轻微', fulfilled: true });
  expect(rec.publicUntil).toBe(330);
  tick(g, 329);
  expect(pub(g, rec.id).status).toBe('公示中');
  expect(pubActive(g)).toHaveLength(1);
  expect(tierOf(g)).toBe(1);
  tick(g, 330);
  expect(pub(g, rec.id).status).toBe('已履行');
  expect(pubActive(g)).toHaveLength(0);
  expect(tierOf(g)).toBe(0);
  const led = expiryLedgers(g);
  expect(led).toHaveLength(1);
  expect(led[0].cat).toBe('公共');
  expect(led[0].ref).toBe(rec.id);
  expect(led[0].day).toBe(330);
  expect(led[0].level).toBe('良好');
  expect(led[0].note).toBe('公示期满，撤下公示');
});

test('C2 到期前一天不翻转：creditExpirePublic 返回值', () => {
  const g = fresh();
  setDay(g, 300);
  const rec = addPub(g, '食安处罚', '轻微已履行记录', { level: '轻微', fulfilled: true });
  expect(ev(g, 'creditExpirePublic(creditState(), 329)')).toEqual({ flipped: 0, pending: 0 });
  expect(pub(g, rec.id).status).toBe('公示中');
  expect(ev(g, 'creditExpirePublic(creditState(), 330)')).toEqual({ flipped: 1, pending: 0 });
  expect(pub(g, rec.id).status).toBe('已履行');
  expect(expiryLedgers(g)).toHaveLength(1);
  // 幂等：同一记录只翻转一次、只写 1 笔
  expect(ev(g, 'creditExpirePublic(creditState(), 330)')).toEqual({ flipped: 0, pending: 0 });
  expect(expiryLedgers(g)).toHaveLength(1);
});

test('C3 未履行到期不改 status，但读数剔除（B 路）', () => {
  const g = fresh();
  setDay(g, 300);
  const rec = addPub(g, '经营异常', '一般未履行记录', { level: '一般' });
  expect(rec.publicUntil).toBe(390);
  tick(g, 390);
  expect(pub(g, rec.id).status).toBe('公示中');
  expect(pubActive(g)).toHaveLength(0);
  expect(ev(g, 'GAME.sel.creditBankFeed().publicActive')).toBe(0);
  expect(tierOf(g)).toBe(0);
  expect(expiryLedgers(g)).toHaveLength(0);
});

test('C4 两条未履行到期：tier 经观察期回落', () => {
  const g = fresh();
  setDay(g, 300);
  addPub(g, '食安处罚', '未履行一', { level: '轻微' });
  addPub(g, '经营异常', '未履行二', { level: '轻微' });
  tick(g, 300);
  expect(tierOf(g)).toBe(2);
  tick(g, 330);
  expect(tierOf(g)).toBe(1); // 原 2 档 → 30 天观察期
  expect(snap(g)._observeUntil).toBe(360);
  expect(pubActive(g)).toHaveLength(0);
  tick(g, 360);
  expect(tierOf(g)).toBe(0);
});

test('C5 修复审核中到期不动', () => {
  const g = fresh();
  setDay(g, 300);
  const rec = addPub(g, '食安处罚', '待修复记录', { level: '轻微', fulfilled: true });
  tick(g, 330); // 翻转 → 已履行
  expect(pub(g, rec.id).status).toBe('已履行');
  const r = ev(g, `creditApplyRepair('${rec.id}')`);
  expect(r && r.status).toBe('审核中');
  expect(pub(g, rec.id).status).toBe('修复审核中');
  tick(g, 335);
  expect(pub(g, rec.id).status).toBe('修复审核中');
  expect(pubActive(g)).toHaveLength(1);
  expect(tierOf(g)).toBe(1); // 审核期计入梯度（v25:484 同款）
  tick(g, 340);
  expect(pub(g, rec.id).status).toBe('已修复');
  expect(pubActive(g)).toHaveLength(0);
});

test('C6 快进逐日一致', () => {
  function build() {
    const g = fresh();
    setDay(g, 300);
    addPub(g, '食安处罚', 'A 路轻微', { level: '轻微', fulfilled: true }); // publicUntil 330
    addPub(g, '经营异常', 'B 路一般', { level: '一般' }); // publicUntil 390
    addPub(g, '食安处罚', 'A 路严重', { level: '严重', fulfilled: true }); // publicUntil 480
    return g;
  }
  // 甲：逐日 tick 到 480
  const gA = build();
  for (let d = 301; d <= 480; d++) tick(gA, d);
  // 乙：一次 adv(180) 到 480
  const gB = build();
  adv(gB, 180);
  // ① 全部 status 逐项相等
  const sA = snap(gA), sB = snap(gB);
  expect(sA.public.map(p => p.status)).toEqual(sB.public.map(p => p.status));
  expect(sA.public.map(p => p.status)).toEqual(['已履行', '公示中', '已履行']);
  // ② 公示期满流水笔数相等；day 取执行日（不回填），故两局设计值不同：
  //    逐日 [330, 480]，一次快进 [480, 480]——这是已接受的执行日口径，不是漏翻
  const ledA = sA.ledger.filter(e => e.kind === '公示期满');
  const ledB = sB.ledger.filter(e => e.kind === '公示期满');
  expect(ledA).toHaveLength(2);
  expect(ledB).toHaveLength(2);
  expect(ledA.map(e => e.day)).toEqual([330, 480]);
  expect(ledB.map(e => e.day)).toEqual([480, 480]);
  // ③ tier 相等（自然错峰到期：逐日局 tier 在 390 已回 1 档、480 回 0，不触发观察期）
  expect(tierOf(gA)).toBe(0);
  expect(tierOf(gB)).toBe(0);
  expect(tierOf(gA)).toBe(tierOf(gB));
});

test('C7 旧档 catch-up', () => {
  const g = fresh();
  setDay(g, 400);
  ev(g, `(function(){ var st = creditState(); st.public.push({ id: 'CPX1', day: 300, kind: '食安处罚', title: '旧档过期记录', level: '轻微', status: '公示中', fulfilled: true, publicUntil: 330 }); })()`);
  ev(g, 'creditRestore()');
  expect(pub(g, 'CPX1').status).toBe('已履行');
  const led = expiryLedgers(g);
  expect(led).toHaveLength(1);
  expect(led[0].day).toBe(400); // 执行日口径，不回填 330
  expect(led[0].ref).toBe('CPX1');
  expect(tierOf(g)).toBe(0);
});

test('C8 税务处罚缴清联动', () => {
  const g = fresh();
  put(g, 'SIM', { day: 300, min: 630, tax: { pendingReturns: [
    { id: 'bill-t', period: '2027年3月', title: '增值税', taxDue: 30000, dueDay: 295, status: '逾期' },
  ], history: [] } });
  tick(g, 300); // 逾期落账
  tick(g, 311); // 逾期 16 天 > 催告期 15 天 → 税务处罚公共记录
  const st1 = snap(g);
  const pen = st1.public.filter(p => p.kind === '税务处罚');
  expect(pen).toHaveLength(1);
  expect(pen[0].publicUntil).toBe(311 + 90);
  expect(pen[0].fulfilled).toBeUndefined();
  // 对照记录：另一期间的税务处罚，不应被联动
  setDay(g, 311);
  const other = addPub(g, '税务处罚', '2027年4月 增值税欠税逾期未缴', { level: '一般' });
  expect(other.publicUntil).toBe(311 + 90);
  // 经 SIM.tax.history 补一条同 period 缴纳
  ev(g, "SIM.tax.pendingReturns = []; SIM.tax.history = [{ day: 312, period: '2027年3月', title: '增值税', totalPaid: 31000, taxDue: 30000, lateFee: 1000 }]; SIM.day = 312;");
  tick(g, 312);
  expect(pub(g, pen[0].id).fulfilled).toBe(true);
  expect(pub(g, pen[0].id).status).toBe('公示中'); // 未到期，仍公示
  expect(pub(g, other.id).fulfilled).toBeUndefined();
  tick(g, 401); // publicUntil 到期
  expect(pub(g, pen[0].id).status).toBe('已履行');
  expect(pub(g, other.id).status).toBe('公示中');
});

test('C9 诉讼记录过期 tier 不变', () => {
  const g = fresh();
  setDay(g, 300);
  const rec = addPub(g, '司法诉讼', '诉讼记录', { level: '一般' });
  expect(rec.publicUntil).toBe(390);
  tick(g, 390);
  expect(pubActive(g)).toHaveLength(0);
  expect(tierOf(g)).toBe(2); // :483 不过滤到期，有意行为
  // 手工置已修复后 tier 经观察期回 0
  ev(g, `(function(){ var p = creditState().public[0]; p.status = '已修复'; p.repairDay = 390; })()`);
  tick(g, 391);
  expect(tierOf(g)).toBe(1); // 2 档结清 → 30 天观察
  tick(g, 421);
  expect(tierOf(g)).toBe(0);
});

test('C10 公共记录页三区', () => {
  const g = fresh();
  setDay(g, 300);
  const a = addPub(g, '食安处罚', 'A 路轻微', { level: '轻微', fulfilled: true }); // publicUntil 330
  const b = addPub(g, '经营异常', 'B 路轻微', { level: '轻微' }); // publicUntil 330
  const d = addPub(g, '食安处罚', '审核中记录', { level: '轻微', fulfilled: true }); // publicUntil 330
  setDay(g, 320);
  const c = addPub(g, '经营异常', '在期轻微', { level: '轻微' }); // publicUntil 350
  tick(g, 330); // a、d 翻转 → 已履行；b 到期未履行；c 在期
  expect(pub(g, a.id).status).toBe('已履行');
  const r = ev(g, `creditApplyRepair('${d.id}')`);
  expect(r && r.status).toBe('审核中');
  tick(g, 335);
  // 三组过滤式（creditTabPublic 同款，不走 DOM）
  const actIds = ev(g, 'GAME.sel.creditPublicActive().map(function (p) { return p.id; })');
  const doneIds = ev(g, `creditState().public.filter(function (p) { return p.status === '已修复' || p.status === '已履行'; }).map(function (p) { return p.id; })`);
  const expIds = ev(g, `creditState().public.filter(function (p) { return p.status === '公示中' && !p.fulfilled && 335 >= p.publicUntil; }).map(function (p) { return p.id; })`);
  expect(actIds.sort()).toEqual([c.id, d.id].sort());
  expect(doneIds).toEqual([a.id]);
  expect(expIds).toEqual([b.id]);
  // 剩余列三分支（creditTabPublic 同款文案）
  const remain = (id) => ev(g, `(function(){ var p = creditState().public.find(function (x) { return x.id === '${id}'; }); var day = 335; return p.status === '修复审核中' ? '审核中' : (day >= p.publicUntil ? '已到期' : '还剩 ' + (p.publicUntil - day) + ' 天'); })()`);
  expect(remain(c.id)).toBe('还剩 15 天');
  expect(remain(d.id)).toBe('审核中');
  expect(remain(b.id)).toBe('已到期');
});

test('C11 日历与门禁一致', () => {
  const g = fresh();
  setDay(g, 300);
  const rec = addPub(g, '食安处罚', '日历记录', { level: '轻微', fulfilled: true });
  expect(rec.publicUntil).toBe(330);
  setDay(g, 329);
  expect(ev(g, `creditApplyRepair('${rec.id}')`)).toBeNull(); // 公示期未满拒
  const cal330 = ev(g, 'GAME.sel.creditCalendar(330, 330)');
  expect(cal330.some(x => x.kind === '公示到期')).toBe(true);
  const cal331 = ev(g, 'GAME.sel.creditCalendar(331, 360)');
  expect(cal331.some(x => x.kind === '公示到期')).toBe(false);
  setDay(g, 330);
  const r = ev(g, `creditApplyRepair('${rec.id}')`);
  expect(r && r.status).toBe('审核中');
});

test('C12 属性测试（fast-check）：随机公共记录到期后状态与流水一致', () => {
  const pubDays = { '轻微': 30, '一般': 90, '严重': 180 };
  fc.assert(fc.property(
    fc.array(fc.record({
      level: fc.constantFrom('轻微', '一般', '严重'),
      fulfilled: fc.boolean(),
      createDay: fc.integer({ min: 300, max: 320 }),
    }), { minLength: 1, maxLength: 5 }),
    (recs) => {
      const g = fresh();
      const ids = [];
      recs.forEach((r, i) => {
        setDay(g, r.createDay);
        const rec = addPub(g, '食安处罚', '随机记录' + i, { level: r.level, fulfilled: r.fulfilled });
        expect(rec.publicUntil).toBe(r.createDay + pubDays[r.level]);
        ids.push({ id: rec.id, fulfilled: r.fulfilled, until: rec.publicUntil });
      });
      const maxUntil = Math.max(...ids.map(x => x.until));
      tick(g, maxUntil + 1);
      const st = snap(g);
      ids.forEach(x => {
        const p = st.public.find(p => p.id === x.id);
        expect(p.status).toBe(x.fulfilled ? '已履行' : '公示中');
      });
      const led = st.ledger.filter(e => e.kind === '公示期满');
      expect(led).toHaveLength(ids.filter(x => x.fulfilled).length);
      expect(pubActive(g)).toHaveLength(0);
      return true;
    }
  ), { numRuns: 25 });
});
