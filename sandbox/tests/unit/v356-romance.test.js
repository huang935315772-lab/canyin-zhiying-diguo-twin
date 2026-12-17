/* twin v3.56 · 心里有个人（romance356.js）：社交恋爱第一步。
 * 认识的人里处成朋友、好感亲密信任够、芥蒂不大的成年街坊
 * 可表达心意，对方按交情与性子接受/婉拒/再相处看看，答复
 * 确定不掷骰；接受后可约会选场所，只扣个人账户绝不扣公司
 * 现金，五维封顶增减留记忆；可和平分手。婉拒有冷静期不刷、
 * 不添芥蒂不惩罚经营；未达那一步/已有伴侣/对方有伴儿/现金
 * 不足/冷静期内一律拒绝零副作用；只看不落键、读档清洗防
 * 串档、开局零变化、不另设来客加成。 */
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

function fresh(withRoster = true) {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  if (withRoster) load(g, 'pop-near-ops.js');
  load(g, 'social350.js');
  load(g, 'romance356.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', revenue: 5800 }
  ];
  GAME.state.money.cash = 500000;`);
  return g;
}
const people = g => J(g, 'social350People()').people;
const view = g => J(g, 'romance356View()');
const bankC = g => ev(g, '_fdrBankC()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.romance356)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  romance356: (GAME.state.cross && GAME.state.cross.romance356) || null,
  social350: (GAME.state.cross && GAME.state.cross.social350) || null })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const confess = (g, id) => J(g, `romance356Confess('${id}')`);
const date = (g, place) => J(g, `romance356Date('${place}')`);
const PARTNERED = ['小两口', '三口之家', '四口之家', '老两口'];
const singleOf = g => people(g).find(p => !PARTNERED.includes(p.family));
const partneredOf = g => people(g).find(p => PARTNERED.includes(p.family));
/* 把某人的关系账摆到指定交情（走 v3.50 同一本账） */
function setRel(g, id, rel) {
  ev(g, `var st = _soc350Ensure();
    st.rel['${id}'] = { familiar: ${rel.familiar}, trust: ${rel.trust},
      intimate: ${rel.intimate}, liking: ${rel.liking}, conflict: ${rel.conflict},
      metDay: GAME.state.time.day, last: {}, mem: [] };`);
}
const HIGH = { familiar: 85, trust: 85, intimate: 80, liking: 90, conflict: 2 };
const GATE_LOW = { familiar: 70, trust: 40, intimate: 35, liking: 55, conflict: 29 };

test('只看不落键：看现状、看卡都不落键不动账，开局零变化', () => {
  const g = fresh();
  const before = snap(g);
  const bank0 = bankC(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.partner).toBeNull();
  expect(v.candidates.length).toBe(12);
  expect(v.places.map(p => p.id)).toEqual(['cafe', 'park', 'cinema', 'dinner']);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const html = ev(g, 'romance356CardHTML()');
  expect(html).toContain('感情的事不催不赶');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
});

test('名册暂缺明说不编人：没拼名册时拒绝零副作用', () => {
  const g = fresh(false);
  const v = view(g);
  expect(v.known).toBe(false);
  expect(v.candidates).toEqual([]);
  expect(v.text).toContain('还没认全');
  expect(ev(g, 'romance356CardHTML()')).toContain('还没认全');
  const r = confess(g, 'soc12345678');
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('还没到那一步不能说出口：交情不够、芥蒂大、对方有伴儿都拒绝零副作用', () => {
  const g = fresh();
  const p = singleOf(g);
  setRel(g, p.personId, { familiar: 30, trust: 20, intimate: 10, liking: 30, conflict: 0 });
  let before = snap(g);
  let r = confess(g, p.personId);
  expect(r.ok).toBe(false);
  expect(['stage', 'closeness']).toContain(r.reason);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  setRel(g, p.personId, { familiar: 85, trust: 85, intimate: 80, liking: 90, conflict: 60 });
  before = snap(g);
  r = confess(g, p.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('conflict');
  expect(r.msg).toContain('芥蒂');
  expect(snap(g)).toEqual(before);

  const q = partneredOf(g);
  expect(q).toBeTruthy();
  setRel(g, q.personId, HIGH);
  before = snap(g);
  r = confess(g, q.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('partnered');
  expect(r.msg).toContain('不打扰人家');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('接受：交情够深对方点头，在一起、留记忆、不花钱不扣公司', () => {
  const g = fresh();
  const p = singleOf(g);
  setRel(g, p.personId, HIGH);
  const bank0 = bankC(g);
  const r = confess(g, p.personId);
  expect(r.ok).toBe(true);
  expect(r.outcome).toBe('accept');
  expect(r.costYuan).toBe(0);
  expect(r.partner.personId).toBe(p.personId);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  const v = view(g);
  expect(v.partner.name).toBe(p.name);
  expect(v.text).toContain('在一起');
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.rel.intimate).toBe(HIGH.intimate + r.deltas.intimate);
  expect(after.mem[0].text).toContain('在一起了');
  expect(after.mem[0].dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const html = ev(g, 'romance356CardHTML()');
  expect(html).toContain('♥ ' + p.name);
  expect(html).toContain('约会去哪儿');
  expect(html).toContain('和平分手');
});

test('答复确定：同一副交情同一副性子，换个存档答复一样', () => {
  const outcomes = [];
  for (let i = 0; i < 2; i++) {
    const g = fresh();
    const p = singleOf(g);
    setRel(g, p.personId, { familiar: 75, trust: 60, intimate: 55, liking: 70, conflict: 5 });
    outcomes.push(confess(g, p.personId).outcome);
  }
  expect(outcomes[0]).toBe(outcomes[1]);
});

test('婉拒：刚够格又带芥蒂对方婉言谢绝，不添芥蒂、冷静期不刷、朋友照做', () => {
  const g = fresh();
  const p = singleOf(g);
  setRel(g, p.personId, GATE_LOW);
  const r = confess(g, p.personId);
  expect(r.ok).toBe(true);
  expect(r.outcome).toBe('decline');
  expect(r.deltas.conflict).toBe(0);
  expect(view(g).partner).toBeNull();
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.rel.conflict).toBe(GATE_LOW.conflict);
  expect(after.mem[0].text).toContain('做朋友更自在');
  // 冷静期内再说：拒绝零副作用
  const before = snap(g);
  const r2 = confess(g, p.personId);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('cooldown');
  expect(r2.msg).toContain(r.cooldownUntilTxt);
  expect(snap(g)).toEqual(before);
  // 过了冷静期、交情也深了，可以再说
  adv(g, 31);
  setRel(g, p.personId, HIGH);
  const r3 = confess(g, p.personId);
  expect(r3.ok).toBe(true);
  expect(r3.outcome).toBe('accept');
});

test('再相处看看：中间交情对方不急着定，冷静期短些', () => {
  let found = null;
  for (let like = 55; like <= 85 && !found; like += 3) {
    const g = fresh();
    const p = singleOf(g);
    setRel(g, p.personId, { familiar: 72, trust: 55, intimate: 45, liking: like, conflict: 4 });
    const r = confess(g, p.personId);
    if (r.ok && r.outcome === 'wait') found = { g, p, r };
  }
  expect(found).toBeTruthy();
  expect(found.r.msg).toContain('再相处看看');
  expect(view(found.g).partner).toBeNull();
  const r2 = confess(found.g, found.p.personId);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('cooldown');
  adv(found.g, 15);
  setRel(found.g, found.p.personId, HIGH);
  expect(confess(found.g, found.p.personId).outcome).toBe('accept');
});

test('已有伴侣不能再对别人说出口，拒绝零副作用', () => {
  const g = fresh();
  const p = singleOf(g);
  setRel(g, p.personId, HIGH);
  expect(confess(g, p.personId).outcome).toBe('accept');
  const other = people(g).find(x => x.personId !== p.personId && !PARTNERED.includes(x.family));
  setRel(g, other.personId, HIGH);
  const before = snap(g);
  const r = confess(g, other.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('hasPartner');
  expect(snap(g)).toEqual(before);
  const r2 = confess(g, p.personId);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('together');
});

test('约会扣个人钱不扣公司：选场所、五维封顶、留记忆、一天一次', () => {
  const g = fresh();
  const p = singleOf(g);
  setRel(g, p.personId, HIGH);
  confess(g, p.personId);
  const bank0 = bankC(g);
  const r = date(g, 'cafe');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(98);
  expect(bankC(g)).toBe(bank0 - 9800);
  expect(cash(g)).toBe(500000);
  for (const k of ['familiar', 'trust', 'intimate', 'liking', 'conflict']) {
    expect(Math.abs(r.deltas[k])).toBeLessThanOrEqual(8);
  }
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.mem[0].text).toContain('街角咖啡馆');
  expect(view(g).partner.dates).toBe(1);
  expect(view(g).partner.datedToday).toBe(true);
  // 同日再约拒绝零副作用
  const before = snap(g);
  const bank1 = bankC(g);
  const r2 = date(g, 'park');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('today');
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank1);
  // 明天去公园不花钱
  adv(g, 1);
  const r3 = date(g, 'park');
  expect(r3.ok).toBe(true);
  expect(r3.costYuan).toBe(0);
  expect(bankC(g)).toBe(bank1);
  expect(cash(g)).toBe(500000);
});

test('约会现金不足拒绝零副作用，明说差多少、指去公园；没伴侣不能约会', () => {
  const g = fresh();
  let r = date(g, 'cafe');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('noPartner');
  expect(hasKey(g)).toBe(false);
  const p = singleOf(g);
  setRel(g, p.personId, HIGH);
  confess(g, p.personId);
  ev(g, 'capState().accounts.founder.bankC = 5000;'); // 个人账户只剩 ¥50
  const before = snap(g);
  r = date(g, 'dinner');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('balance');
  expect(r.msg).toContain('¥50');
  expect(r.msg).toContain('不能动公司的钱');
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(5000);
  expect(cash(g)).toBe(500000);
  // 假场所同样零副作用
  r = date(g, 'moon');
  expect(r.ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('和平分手：不花钱、留记忆、刚分开不立刻再提，之后可重新开始', () => {
  const g = fresh();
  const p = singleOf(g);
  setRel(g, p.personId, HIGH);
  confess(g, p.personId);
  date(g, 'park');
  adv(g, 3);
  const bank0 = bankC(g);
  const r = J(g, 'romance356BreakUp()');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(0);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  expect(view(g).partner).toBeNull();
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.mem[0].text).toContain('和平分开');
  expect(after.rel.intimate).toBeLessThan(100);
  // 刚分开冷静期内不能立刻再提
  const before = snap(g);
  const r2 = confess(g, p.personId);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
  // 没伴侣时分手拒绝
  expect(J(g, 'romance356BreakUp()').ok).toBe(false);
  // 过了冷静期、交情还在，可以重新说出口
  adv(g, 31);
  setRel(g, p.personId, HIGH);
  expect(confess(g, p.personId).outcome).toBe('accept');
});

test('Restore 清洗：坏档收回界内、旧档清残留不串档', () => {
  const g = fresh();
  const p = singleOf(g);
  setRel(g, p.personId, HIGH);
  confess(g, p.personId);
  const saved = J(g, 'GAME.state.cross.romance356');
  // 塞坏数据：原型键、假人、未来日子、天文数、多余格子
  const dirty = JSON.parse(JSON.stringify(saved));
  dirty.partner.sinceDay = 999999;
  dirty.partner.dates = 1e12;
  dirty.cooldowns = { '__proto__': 999999, soc12345678: 999999, bad: 10 };
  dirty.history.push({ day: 999999, personId: 'x', name: '假', kind: 'hack', text: '假事' });
  dirty.stats.costTotal = -5;
  dirty.extra = { hack: 1 };
  ev(g, `romance356Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.romance356');
  expect(st.partner.personId).toBe(p.personId);
  expect(st.partner.sinceDay).toBeLessThanOrEqual(ev(g, 'GAME.state.time.day'));
  expect(st.partner.dates).toBeLessThanOrEqual(100000);
  expect(Object.keys(st.cooldowns)).not.toContain('__proto__');
  expect(st.cooldowns.bad).toBeUndefined();
  expect(st.cooldowns.soc12345678).toBeLessThanOrEqual(ev(g, 'GAME.state.time.day') + 90);
  expect(st.history.every(h => h.kind !== 'hack')).toBe(true);
  expect(st.stats.costTotal).toBe(0);
  expect(st.extra).toBeUndefined();
  // 假伴侣整格收走
  ev(g, `romance356Restore({ partner: { personId: 'nope', name: '假人' }, cooldowns: {} })`);
  expect(view(g).partner).toBeNull();
  // 旧档传 undefined 清残留
  ev(g, 'romance356Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).partner).toBeNull();
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形够大', () => {
  const g = fresh();
  const p = singleOf(g);
  setRel(g, p.personId, HIGH);
  const msgs = [ev(g, 'romance356CardHTML()')];
  msgs.push(confess(g, p.personId).msg);
  msgs.push(ev(g, 'romance356CardHTML()'));
  msgs.push(date(g, 'cinema').msg);
  adv(g, 1);
  msgs.push(J(g, 'romance356BreakUp()').msg);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '好感度', '亲密度', '模块', '系统', '功能清单', '第' + '天'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const g2 = fresh();
  const p2 = singleOf(g2);
  setRel(g2, p2.personId, HIGH);
  const html = ev(g2, 'romance356CardHTML()');
  expect(html).toContain('♥ 把心意说出口');
  expect(html).toContain('min-height:44px');
});
