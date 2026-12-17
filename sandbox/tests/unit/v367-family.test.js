/* twin v3.67 · 一起过日子（family367.js）：社交家庭一步。
 * 在已成家基础上共同生活：每月共同开支只回看现账（担法读
 * 成家账、房租水电买菜认个人流水、认不出明说暂缺、不另扣
 * 一笔防双计），一起做件事四选（做饭/散步/看父母/短途出
 * 行）对方按性子交情确定性回应、记忆写回关系账，家庭小目
 * 标攒钱真扣个人账户一处出口留凭证、隔些日子再攒、放下
 * 两步确认原样退回，回看对照近一个月对再往前一个月。未
 * 成家明说先成家不强制主线；拒绝零副作用、绝不动公司现
 * 金、不给经营加成；只看不落键、读档清洗防串档。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

function fresh() {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'pop-near-ops.js');
  load(g, 'social350.js');
  load(g, 'romance356.js');
  load(g, 'marry364.js');
  load(g, 'family367.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', revenue: 5800 }
  ];
  GAME.state.money.cash = 500000;`);
  return g;
}
const people = g => J(g, 'social350People()').people;
const view = g => J(g, 'family367View()');
const bankC = g => ev(g, '_fdrBankC()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.family367)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  family367: (GAME.state.cross && GAME.state.cross.family367) || null,
  marry364: (GAME.state.cross && GAME.state.cross.marry364) || null,
  romance356: (GAME.state.cross && GAME.state.cross.romance356) || null,
  social350: (GAME.state.cross && GAME.state.cross.social350) || null,
  founderLife: GAME.state.founderLife || null })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const PARTNERED = ['小两口', '三口之家', '四口之家', '老两口'];
const singlesOf = g => people(g).filter(p => !PARTNERED.includes(p.family));
function setRel(g, id, rel) {
  ev(g, `var st = _soc350Ensure();
    st.rel['${id}'] = { familiar: ${rel.familiar}, trust: ${rel.trust},
      intimate: ${rel.intimate}, liking: ${rel.liking}, conflict: ${rel.conflict},
      metDay: GAME.state.time.day, last: {}, mem: [] };`);
}
const HIGH = { familiar: 85, trust: 85, intimate: 80, liking: 90, conflict: 2 };
/* 与指定街坊在一起、求婚、领证、定担法，成一家人 */
function married(g, person) {
  setRel(g, person.personId, HIGH);
  expect(J(g, `romance356Confess('${person.personId}')`).outcome).toBe('accept');
  for (let i = 0; i < 3; i++) {
    expect(J(g, "romance356Date('park')").ok).toBe(true);
    adv(g, 1);
  }
  adv(g, 27);
  setRel(g, person.personId, HIGH);
  expect(J(g, 'marry364Propose()').outcome).toBe('accept');
  expect(J(g, 'marry364Register()').ok).toBe(true);
  expect(J(g, "marry364Share('half')").ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 500000;'); // 推进日子带来的经营收入不算在本卡头上
  return person;
}
const together = (g, id) => J(g, `family367Together('${id}')`);

test('只看不落键：未成家明说先成家不强制，看卡不动账、开局零变化', () => {
  const g = fresh();
  const before = snap(g);
  const bank0 = bankC(g);
  const v = view(g);
  expect(v.married).toBe(false);
  expect(v.reason).toBe('notMarried');
  expect(v.spouse).toBeNull();
  expect(v.text).toContain('还没成家');
  expect(v.text).toContain('店照样开');
  expect(v.acts.map(a => a.id)).toEqual(['cook', 'walk', 'parents', 'trip']);
  expect(v.acts.every(a => !a.ready)).toBe(true);
  expect(v.goalOptions.map(x => x.id))
    .toEqual(['fridge', 'parents', 'journey', 'home']);
  expect(v.saveSteps).toEqual([500, 1000, 2000, 5000]);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const html = ev(g, 'family367CardHTML()');
  expect(html).toContain('先成家，再一起过日子');
  expect(html).toContain('不用为了它耽误开店');
  expect(html).not.toContain('data-family367-act="together:');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
});

test('未成家一切动作拒绝零副作用：定下来没领证也先领证', () => {
  const g = fresh();
  let before = snap(g);
  for (const code of ["family367Together('cook')", "family367GoalSet('fridge')",
    'family367GoalSave(500)', 'family367GoalDrop(true)']) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('notMarried');
    expect(r.msg).toContain('还没成家');
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  // 求婚答应了还没领证：明说先领证
  const p = singlesOf(g)[0];
  setRel(g, p.personId, HIGH);
  J(g, `romance356Confess('${p.personId}')`);
  for (let i = 0; i < 3; i++) { J(g, "romance356Date('park')"); adv(g, 1); }
  adv(g, 27);
  setRel(g, p.personId, HIGH);
  expect(J(g, 'marry364Propose()').outcome).toBe('accept');
  before = snap(g);
  const r = together(g, 'walk');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('engaged');
  expect(r.msg).toContain('去领证');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('每月共同开支只回看：担法读成家账、三笔认个人流水、暂缺明说不另扣', () => {
  const g = fresh();
  married(g, singlesOf(g)[0]);
  const bank0 = bankC(g);
  const before = snap(g);
  let v = view(g);
  expect(v.married).toBe(true);
  expect(v.monthly.familyMonthlyYuan).toBe(10800);
  expect(v.monthly.shareName).toBe('各担一半');
  expect(v.monthly.yourShareYuan).toBe(5400);
  expect(v.monthly.partnerShareYuan).toBe(5400);
  expect(v.monthly.text).toContain('不另扣一笔');
  expect(v.monthly.lines.map(l => l.id))
    .toEqual(['rent', 'utilities', 'groceries']);
  // 个人流水里认不出三笔：明说暂缺、不编数
  for (const line of v.monthly.lines) {
    expect(line.yuan).toBeNull();
    expect(line.text).toContain('暂缺，不编数');
  }
  expect(hasKey(g)).toBe(false); // 只回看不落键
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank0);

  // 个人流水里真有这三笔：认得多少说多少，上个月的进对照
  ev(g, `var fl = fdrState(true);
    var today = GAME.state.time.day;
    fl.ledger.push({ day: today, kind: 'other', amountC: -350000, note: '这个月房租交了' });
    fl.ledger.push({ day: today - 2, kind: 'other', amountC: -42000, note: '水电燃气费' });
    fl.ledger.push({ day: today - 3, kind: 'other', amountC: -86000, note: '去菜市场买菜' });
    fl.ledger.push({ day: today - 40, kind: 'other', amountC: -350000, note: '上个月房租交了' });
    fl.ledger.push({ day: today, kind: 'other', amountC: 999900, note: '房租退回一笔进账不算开支' });`);
  v = view(g);
  const byId = Object.fromEntries(v.monthly.lines.map(l => [l.id, l]));
  expect(byId.rent.yuan).toBe(3500);
  expect(byId.rent.earlierYuan).toBe(3500);
  expect(byId.utilities.yuan).toBe(420);
  expect(byId.groceries.yuan).toBe(860);
  expect(byId.groceries.text).toContain('¥860');
  expect(v.review.text).toContain('房租住处近一个月¥3,500');
  expect(bankC(g)).toBe(bank0); // 回看不扣钱
  expect(cash(g)).toBe(500000);
  expect(ev(g, 'family367CardHTML()')).toContain('⚖ 每月共同开支');
});

test('一起做件事：真扣个人账户留凭证、记忆写回关系账、公司现金不动', () => {
  const g = fresh();
  const p = married(g, singlesOf(g)[0]);
  const bank0 = bankC(g);
  const r = together(g, 'cook');
  expect(r.ok).toBe(true);
  expect(r.act).toBe('cook');
  expect(['warm', 'plain', 'quiet']).toContain(r.warmth);
  expect(r.costYuan).toBe(120);
  expect(bankC(g)).toBe(bank0 - 12000);
  expect(cash(g)).toBe(500000);
  const voucher = J(g, 'GAME.state.founderLife.ledger')
    .find(l => l.amountC === -12000);
  expect(voucher).toBeTruthy();
  expect(voucher.note).toContain('买菜回家做饭');
  expect(voucher.note).toContain('从个人账户出');
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.mem[0].text).toContain('做');
  expect(after.mem[0].dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  for (const k of ['familiar', 'trust', 'intimate', 'liking', 'conflict']) {
    expect(Math.abs(r.deltas[k])).toBeLessThanOrEqual(8);
  }
  expect(view(g).history[0].kind).toBe('together');
  expect(view(g).history[0].actId).toBe('cook');

  // 散步不花钱，第二天就能做
  adv(g, 1);
  const walk = together(g, 'walk');
  expect(walk.ok).toBe(true);
  expect(walk.costYuan).toBe(0);
  expect(walk.msg).toContain('没花钱');
  expect(bankC(g)).toBe(bank0 - 12000);
  expect(cash(g)).toBe(500000);
});

test('一起做件事的规矩：一天一件、同一件隔些日子、假选项拒绝零副作用', () => {
  const g = fresh();
  married(g, singlesOf(g)[0]);
  expect(together(g, 'cook').ok).toBe(true);
  let before = snap(g);
  let r = together(g, 'walk');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('sameDay');
  expect(snap(g)).toEqual(before);
  adv(g, 1);
  before = snap(g);
  r = together(g, 'cook'); // 做饭隔三天
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('actCooldown');
  expect(r.msg).toContain('之后再做这件');
  expect(snap(g)).toEqual(before);
  r = together(g, 'moon');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('act');
  expect(snap(g)).toEqual(before);
  adv(g, 2);
  expect(together(g, 'cook').ok).toBe(true);
  // 短途出行花得多、隔得久
  adv(g, 1);
  const bank0 = bankC(g);
  const trip = together(g, 'trip');
  expect(trip.ok).toBe(true);
  expect(trip.costYuan).toBe(1800);
  expect(bankC(g)).toBe(bank0 - 180000);
  expect(cash(g)).toBe(500000);
});

test('钱不够一起做件事拒绝零副作用、回应确定：明说差多少，换存档回应一样', () => {
  const results = [];
  for (let i = 0; i < 2; i++) {
    const gg = fresh();
    married(gg, singlesOf(gg)[0]);
    const rr = together(gg, 'parents');
    results.push({ warmth: rr.warmth, msg: rr.msg, deltas: rr.deltas });
  }
  expect(results[0]).toEqual(results[1]);
  const g = fresh();
  married(g, singlesOf(g)[0]);
  ev(g, 'capState().accounts.founder.bankC = 100000;'); // 个人账户只剩 ¥1,000
  const before = snap(g);
  const r = together(g, 'trip');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('balance');
  expect(r.msg).toContain('还差¥800');
  expect(r.msg).toContain('不能动公司的钱');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(100000);
  expect(cash(g)).toBe(500000);
  // 不花钱的散步照样能做
  expect(together(g, 'walk').ok).toBe(true);
});

test('家庭小目标：定目标不花钱、攒钱真扣留凭证、隔些日子再攒、攒满办成', () => {
  const g = fresh();
  const p = married(g, singlesOf(g)[0]);
  // 还没定目标不能攒
  expect(J(g, 'family367GoalSave(500)').reason).toBe('noGoal');
  expect(hasKey(g)).toBe(false);
  const bank0 = bankC(g);
  const set = J(g, "family367GoalSet('fridge')");
  expect(set.ok).toBe(true);
  expect(set.costYuan).toBe(0);
  expect(set.targetYuan).toBe(6000);
  expect(bankC(g)).toBe(bank0);
  // 正攒着不能再定新的、假目标拒绝
  expect(J(g, "family367GoalSet('journey')").reason).toBe('goalBusy');
  expect(J(g, "family367GoalSet('moon')").ok).toBe(false);
  expect(J(g, 'family367GoalSave(123)').reason).toBe('amount');

  const s1 = J(g, 'family367GoalSave(2000)');
  expect(s1.ok).toBe(true);
  expect(s1.savedYuan).toBe(2000);
  expect(s1.done).toBe(false);
  expect(bankC(g)).toBe(bank0 - 200000);
  expect(cash(g)).toBe(500000);
  const voucher = J(g, 'GAME.state.founderLife.ledger')
    .find(l => l.amountC === -200000);
  expect(voucher.note).toContain('小目标「换台新冰箱」');
  expect(voucher.note).toContain('从个人账户出');
  expect(view(g).goal).toMatchObject({ savedYuan: 2000, leftYuan: 4000, pct: 33 });

  // 隔些日子再攒下一笔，期间拒绝零副作用
  const before = snap(g);
  const early = J(g, 'family367GoalSave(2000)');
  expect(early.ok).toBe(false);
  expect(early.reason).toBe('saveCooldown');
  expect(snap(g)).toEqual(before);
  adv(g, 7);
  expect(J(g, 'family367GoalSave(2000)').savedYuan).toBe(4000);
  adv(g, 7);
  // 最后一笔只攒差的那点，多的一分不扣
  const bank1 = bankC(g);
  const last = J(g, 'family367GoalSave(5000)');
  expect(last.ok).toBe(true);
  expect(last.amountYuan).toBe(2000);
  expect(last.done).toBe(true);
  expect(last.msg).toContain('办成了');
  expect(bankC(g)).toBe(bank1 - 200000);
  expect(view(g).goal.done).toBe(true);
  expect(view(g).goal.pct).toBe(100);
  expect(view(g).history.map(h => h.kind))
    .toEqual(['goal-done', 'goal-save', 'goal-save', 'goal-save', 'goal-set']);
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.mem[0].text).toContain('攒满了');
  // 攒满了不能再攒、刚办成隔些日子再定新的
  expect(J(g, 'family367GoalSave(500)').reason).toBe('goalDone');
  expect(J(g, "family367GoalSet('journey')").reason).toBe('goalCooldown');
  adv(g, 7);
  expect(J(g, "family367GoalSet('journey')").ok).toBe(true);
});

test('小目标放下两步确认：先问一句什么都不变，确认后原样退回个人账户', () => {
  const g = fresh();
  married(g, singlesOf(g)[0]);
  J(g, "family367GoalSet('parents')");
  J(g, 'family367GoalSave(1000)');
  const bank0 = bankC(g);
  const before = snap(g);
  const ask = J(g, 'family367GoalDrop()');
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.msg).toContain('退回你个人账户');
  expect(snap(g)).toEqual(before);
  const r = J(g, 'family367GoalDrop(true)');
  expect(r.ok).toBe(true);
  expect(r.refundYuan).toBe(1000);
  expect(bankC(g)).toBe(bank0 + 100000);
  expect(cash(g)).toBe(500000);
  const voucher = J(g, 'GAME.state.founderLife.ledger')
    .find(l => l.amountC === 100000);
  expect(voucher.note).toContain('退回个人账户');
  expect(view(g).goal).toBeNull();
  expect(view(g).history[0].kind).toBe('goal-drop');
  // 刚放下隔些日子再定新的
  expect(J(g, "family367GoalSet('fridge')").reason).toBe('goalCooldown');
  adv(g, 14);
  expect(J(g, "family367GoalSet('fridge')").ok).toBe(true);
  // 没定目标时放下拒绝
  const g2 = fresh();
  married(g2, singlesOf(g2)[0]);
  expect(J(g2, 'family367GoalDrop(true)').reason).toBe('noGoal');
  expect(hasKey(g2)).toBe(false);
});

test('回看对照：近一个月与再往前一个月一起做过几件、花了多少、攒了多少', () => {
  const g = fresh();
  married(g, singlesOf(g)[0]);
  together(g, 'cook');
  adv(g, 1);
  together(g, 'walk');
  J(g, "family367GoalSet('fridge')");
  J(g, 'family367GoalSave(1000)');
  let review = view(g).review;
  expect(review.recent).toEqual({ together: 2, togetherCostYuan: 120, goalSavedYuan: 1000 });
  expect(review.earlier).toEqual({ together: 0, togetherCostYuan: 0, goalSavedYuan: 0 });
  expect(review.text).toContain('近一个月一起做过2件事');
  // 过了四十天，这些事落进再往前那个月
  adv(g, 40);
  review = view(g).review;
  expect(review.recent.together).toBe(0);
  expect(review.earlier).toEqual({ together: 2, togetherCostYuan: 120, goalSavedYuan: 1000 });
  expect(ev(g, 'family367CardHTML()')).toContain('☰ 回看对照');
});

test('Restore 清洗：坏档收回界内、旧档清残留不串档', () => {
  const g = fresh();
  married(g, singlesOf(g)[0]);
  together(g, 'cook');
  J(g, "family367GoalSet('fridge')");
  J(g, 'family367GoalSave(1000)');
  const saved = J(g, 'GAME.state.cross.family367');
  const dirty = JSON.parse(JSON.stringify(saved));
  dirty.lastTogetherDay = 999999;
  dirty.lastTogether = { cook: 999999, moon: 5, '__proto__': 5 };
  dirty.goal.targetYuan = 1e12;
  dirty.goal.savedYuan = 1e12;
  dirty.goal.setDay = 999999;
  dirty.goalCooldownUntil = 999999;
  dirty.history.push({ day: 999999, personId: 'x', name: '假', kind: 'hack', text: '假事' });
  dirty.stats.costTotal = -5;
  dirty.extra = { hack: 1 };
  ev(g, `family367Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.family367');
  const today = ev(g, 'GAME.state.time.day');
  expect(st.lastTogetherDay).toBeLessThanOrEqual(today);
  expect(st.lastTogether.cook).toBeLessThanOrEqual(today);
  expect(st.lastTogether.moon).toBeUndefined();
  expect(st.goal.targetYuan).toBe(6000); // 目标金额认预设，不认坏档天文数
  expect(st.goal.savedYuan).toBe(1000); // v3.69 勾稽：已攒只认真攒过的总数
  expect(st.goalCooldownUntil).toBeLessThanOrEqual(today + 90);
  expect(st.history.every(h => h.kind !== 'hack')).toBe(true);
  expect(st.stats.costTotal).toBe(0);
  expect(st.extra).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 假目标整格收走
  ev(g, `family367Restore({ goal: { id: 'moon', savedYuan: 99999 },
    lastTogether: {}, history: [] })`);
  expect(view(g).goal).toBeNull();
  // 旧档传 undefined 清残留
  ev(g, 'family367Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).goal).toBeNull();
  expect(view(g).history).toEqual([]);
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形够大', () => {
  const g = fresh();
  married(g, singlesOf(g)[0]);
  const msgs = [ev(g, 'family367CardHTML()')];
  msgs.push(together(g, 'cook').msg);
  adv(g, 1);
  msgs.push(together(g, 'walk').msg);
  msgs.push(J(g, "family367GoalSet('fridge')").msg);
  msgs.push(J(g, 'family367GoalSave(500)').msg);
  msgs.push(ev(g, 'family367CardHTML()'));
  msgs.push(J(g, 'family367GoalDrop()').msg);
  msgs.push(J(g, 'family367GoalDrop(true)').msg);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '好感度', '亲密度', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const html = ev(g, 'family367CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('backdrop-filter:blur(10px)'); // 深玻璃面板
  expect(html).toContain('♥ 一起做件事');
});

test('按钮绑定与挂载：Bind 一起做饭办得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  married(g, singlesOf(g)[0]);
  ev(g, `var __handlers = [];
    var __root = { querySelectorAll: function () {
      return [{ getAttribute: function () { return 'together:cook'; },
        addEventListener: function (evName, fn) { __handlers.push(fn); } }];
    } };
    var __redraws = 0;
    family367Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers[0]();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(view(g).history[0].actId).toBe('cook');
  expect(cash(g)).toBe(500000);
  // 统一动作入口
  adv(g, 1);
  expect(J(g, "family367Act('together', 'walk')").ok).toBe(true);
  expect(J(g, "family367Act('moon')").ok).toBe(false);

  const g2 = fresh();
  const before = snap(g2);
  ev(g2, `var __kids = [];
    var __box = { innerHTML: '', querySelectorAll: function () { return []; } };
    var __origCreate = document.createElement;
    document.createElement = function () {
      return { className: '', style: {}, innerHTML: '',
        querySelector: function () { return __box; } };
    };
    var __el = { appendChild: function (c) { __kids.push(c); } };
    var __mounted = family367Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('一起过日子');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('family367Box');
  expect(ev(g2, '__box.innerHTML')).toContain('family367-card');
  expect(snap(g2)).toEqual(before);
});
