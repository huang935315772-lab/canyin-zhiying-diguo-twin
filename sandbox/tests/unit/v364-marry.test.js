/* twin v3.64 · 成家这一步（marry364.js）：社交婚姻第一步。
 * 在恋爱关系处稳的基础上亲手求婚，对方按交情与性子答应/
 * 婉拒/再等等，答复确定不掷骰；答应才买戒指、领证成一家
 * 人、办婚礼、定共同生活支出担法并回看。戒指与婚礼只扣
 * 个人账户一处出口留凭证，绝不动公司现金；共同生活担法
 * 不另扣一笔、家庭每月开销不算两遍。家里已记着具名家人
 * 且对不上时降级只回看支出。没伴侣/日子短/交情不够/对方
 * 家里有伴儿/钱不够/冷静期内一律拒绝零副作用；和平分开
 * 两步确认；只看不落键、读档清洗防串档、开局零变化。 */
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
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', revenue: 5800 }
  ];
  GAME.state.money.cash = 500000;`);
  return g;
}
const people = g => J(g, 'social350People()').people;
const view = g => J(g, 'marry364View()');
const bankC = g => ev(g, '_fdrBankC()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.marry364)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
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
const GATE_MIN = { familiar: 70, trust: 60, intimate: 55, liking: 65, conflict: 30 };
/* 与指定街坊在一起、约会三回、处满三十天，再摆到指定交情 */
function together(g, person, relAfter = HIGH) {
  setRel(g, person.personId, HIGH);
  const c = J(g, `romance356Confess('${person.personId}')`);
  expect(c.outcome).toBe('accept');
  for (let i = 0; i < 3; i++) {
    expect(J(g, "romance356Date('park')").ok).toBe(true);
    adv(g, 1);
  }
  adv(g, 27);
  setRel(g, person.personId, relAfter);
  ev(g, 'GAME.state.money.cash = 500000;'); // 推进日子带来的经营收入不算在本卡头上
  return person;
}
const propose = g => J(g, 'marry364Propose()');

test('只看不落键：没伴侣时明说一步一步来，看卡不动账、开局零变化', () => {
  const g = fresh();
  const before = snap(g);
  const bank0 = bankC(g);
  const v = view(g);
  expect(v.stage).toBe('none');
  expect(v.partner).toBeNull();
  expect(v.canPropose).toBe(false);
  expect(v.reason).toBe('noPartner');
  expect(v.ringYuan).toBe(12800);
  expect(v.weddings.map(w => w.id)).toEqual(['small', 'warm', 'grand']);
  expect(v.shares.map(s => s.id)).toEqual(['half', 'meMore', 'partnerMore']);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const html = ev(g, 'marry364CardHTML()');
  expect(html).toContain('成家的事不催不赶');
  expect(html).toContain('店照样开');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
});

test('还没到那一步不能求婚：没伴侣、日子还短、交情不够、对方家里有伴儿都拒绝零副作用', () => {
  const g = fresh();
  let before = snap(g);
  let r = propose(g);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('noPartner');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  const p = singlesOf(g)[0];
  setRel(g, p.personId, HIGH);
  expect(J(g, `romance356Confess('${p.personId}')`).outcome).toBe('accept');
  before = snap(g);
  r = propose(g);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('togetherShort');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  // 处满日子但交情回落：拒绝零副作用
  for (let i = 0; i < 3; i++) { J(g, "romance356Date('park')"); adv(g, 1); }
  adv(g, 27);
  setRel(g, p.personId, { familiar: 70, trust: 50, intimate: 40, liking: 60, conflict: 5 });
  before = snap(g);
  r = propose(g);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('closeness');
  expect(snap(g)).toEqual(before);

  // 恋爱账上的人家里已有伴儿：不打扰人家
  const q = people(g).find(x => PARTNERED.includes(x.family));
  expect(q).toBeTruthy();
  ev(g, `GAME.state.cross.romance356.partner = {
    personId: '${q.personId}', name: ${JSON.stringify(q.name)},
    sinceDay: GAME.state.time.day - 60, dates: 5, lastDateDay: 0 };`);
  setRel(g, q.personId, HIGH);
  before = snap(g);
  r = propose(g);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('partnered');
  expect(r.msg).toContain('不打扰人家');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('求婚答应：亲手求婚真扣个人账户买戒指留凭证，公司现金不动，重复求婚拒绝', () => {
  const g = fresh();
  const p = together(g, singlesOf(g)[0]);
  expect(view(g).canPropose).toBe(true);
  expect(ev(g, 'marry364CardHTML()')).toContain('♥ 亲手求婚');
  const bank0 = bankC(g);
  const r = propose(g);
  expect(r.ok).toBe(true);
  expect(r.outcome).toBe('accept');
  expect(r.costYuan).toBe(12800);
  expect(r.stage).toBe('engaged');
  expect(bankC(g)).toBe(bank0 - 1280000);
  expect(cash(g)).toBe(500000);
  const ledger = J(g, 'GAME.state.founderLife.ledger');
  const voucher = ledger.find(l => l.amountC === -1280000);
  expect(voucher).toBeTruthy();
  expect(voucher.note).toContain('求婚买了戒指');
  expect(voucher.note).toContain('从个人账户出');
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.mem[0].text).toContain('戒指戴上了');
  expect(after.mem[0].dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  for (const k of ['familiar', 'trust', 'intimate', 'liking', 'conflict']) {
    expect(Math.abs(r.deltas[k])).toBeLessThanOrEqual(8);
  }
  const html = ev(g, 'marry364CardHTML()');
  expect(html).toContain('✎ 去领证');
  const before = snap(g);
  const again = propose(g);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('engaged');
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank0 - 1280000);
});

test('领证与共同生活分担：家里记名成一家人、每月开销不双计、担法回看与改担法隔些日子', () => {
  const g = fresh();
  const p = together(g, singlesOf(g)[0]);
  propose(g);
  const monthly0 = view(g).familyMonthlyYuan;
  expect(monthly0).toBe(10800);
  const bank0 = bankC(g);
  const r = J(g, 'marry364Register()');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(0);
  expect(r.msg).toContain('成了一家人');
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  // 家里那本账记名成眼前这个人，每月家庭开销仍是原来一笔
  const life = J(g, 'fdrLifeOverview()');
  expect(life.family.spouse).toBe(true);
  expect(life.members.find(m => m.role === 'spouse').name).toBe(p.name);
  expect(view(g).familyMonthlyYuan).toBe(monthly0);
  expect(J(g, 'marry364Register()').ok).toBe(false);

  const share = J(g, "marry364Share('half')");
  expect(share.ok).toBe(true);
  expect(share.costYuan).toBe(0);
  expect(share.share).toMatchObject({ mode: 'half', familyMonthlyYuan: 10800,
    yourShareYuan: 5400, partnerShareYuan: 5400 });
  expect(share.msg).toContain('不另扣一笔');
  expect(bankC(g)).toBe(bank0); // 定担法不另扣，防双计
  expect(cash(g)).toBe(500000);
  expect(J(g, "marry364Share('half')").reason).toBe('sameShare');
  const early = J(g, "marry364Share('meMore')");
  expect(early.ok).toBe(false);
  expect(early.reason).toBe('shareCooldown');
  adv(g, 31);
  const changed = J(g, "marry364Share('meMore')");
  expect(changed.ok).toBe(true);
  expect(changed.share.yourShareYuan).toBe(7560);
  const v = view(g);
  expect(v.stage).toBe('married');
  expect(v.spouse.shareName).toBe('你多担一些');
  expect(v.history.map(h => h.kind)).toEqual(['share', 'share', 'register', 'propose-accept']);
  expect(ev(g, 'marry364CardHTML()')).toContain('共同生活支出怎么分担');
});

test('办婚礼真扣个人账户一次：留凭证、重复办与假档位拒绝、钱不够明说差多少', () => {
  const g = fresh();
  together(g, singlesOf(g)[0]);
  propose(g);
  // 还没领证不能办婚礼
  expect(J(g, "marry364Wedding('warm')").reason).toBe('notMarried');
  J(g, 'marry364Register()');
  expect(J(g, "marry364Wedding('moon')").ok).toBe(false);
  ev(g, 'capState().accounts.founder.bankC = 1000000;'); // 个人账户只剩 ¥10,000
  const before = snap(g);
  const poor = J(g, "marry364Wedding('warm')");
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('balance');
  expect(poor.msg).toContain('还差¥48,800');
  expect(poor.msg).toContain('不能动公司的钱');
  expect(snap(g)).toEqual(before);
  ev(g, 'capState().accounts.founder.bankC = 150000000;');
  const bank0 = bankC(g);
  const r = J(g, "marry364Wedding('warm')");
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(58800);
  expect(bankC(g)).toBe(bank0 - 5880000);
  expect(cash(g)).toBe(500000);
  const voucher = J(g, 'GAME.state.founderLife.ledger')
    .find(l => l.amountC === -5880000);
  expect(voucher.note).toContain('温馨婚宴');
  expect(voucher.note).toContain('从个人账户出');
  expect(view(g).spouse.weddingName).toBe('温馨婚宴');
  const again = J(g, "marry364Wedding('small')");
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('alreadyWed');
  expect(bankC(g)).toBe(bank0 - 5880000);
});

test('答复确定：同一副交情同一副性子，换个存档答复一样', () => {
  const outcomes = [];
  for (let i = 0; i < 2; i++) {
    const g = fresh();
    together(g, singlesOf(g)[0],
      { familiar: 75, trust: 70, intimate: 65, liking: 75, conflict: 10 });
    outcomes.push(propose(g).outcome);
  }
  expect(outcomes[0]).toBe(outcomes[1]);
});

test('婉拒与再等等：不花钱不添芥蒂、过些日子再提，交情深了可以再求婚', () => {
  // 找一位刚够格求婚却会婉拒或说再等等的街坊（答复由性子定，逐位试）
  let found = null;
  const probe = fresh();
  const count = singlesOf(probe).length;
  for (let i = 0; i < count && !found; i++) {
    const g = fresh();
    const p = together(g, singlesOf(g)[i], GATE_MIN);
    const bank0 = bankC(g);
    const r = propose(g);
    if (r.ok && r.outcome !== 'accept') found = { g, p, r, bank0 };
  }
  expect(found).toBeTruthy();
  const { g, p, r, bank0 } = found;
  expect(['decline', 'wait']).toContain(r.outcome);
  expect(r.costYuan).toBe(0);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  expect(r.deltas.conflict).toBe(0);
  expect(view(g).stage).toBe('none');
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.rel.conflict).toBe(GATE_MIN.conflict);
  // 冷静期内再提：拒绝零副作用
  const before = snap(g);
  const again = propose(g);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(again.msg).toContain(r.cooldownUntilTxt);
  expect(snap(g)).toEqual(before);
  // 过了日子、交情也深了，可以再求婚
  adv(g, 91);
  setRel(g, p.personId, HIGH);
  const retry = propose(g);
  expect(retry.ok).toBe(true);
  expect(retry.outcome).toBe('accept');
});

test('钱不够求婚拒绝零副作用：戒指钱没备足先不问，什么都不记', () => {
  const g = fresh();
  together(g, singlesOf(g)[0]);
  ev(g, 'capState().accounts.founder.bankC = 100000;'); // 个人账户只剩 ¥1,000
  const before = snap(g);
  const r = propose(g);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('balance');
  expect(r.msg).toContain('还差¥11,800');
  expect(r.msg).toContain('不能动公司的钱');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(100000);
  expect(cash(g)).toBe(500000);
});

test('家里已记着具名家人时降级：不另造第二位家人，只回看共同生活支出', () => {
  const g = fresh();
  together(g, singlesOf(g)[0]);
  ev(g, `var fl = fdrState(true);
    fl.life = { family: { spouse: true, children: 2, education: 'public', medical: 'basic' },
      members: [{ id: 'spouse', name: '陈静', role: 'spouse', ageAtAnchor: 37,
        anchorDay: GAME.state.time.day, ability: 58, horizon: 55,
        eduPath: null, career: null }] };`);
  const before = snap(g);
  const bank0 = bankC(g);
  const v = view(g);
  expect(v.downgraded).toBe(true);
  expect(v.conflictName).toBe('陈静');
  expect(v.canPropose).toBe(false);
  expect(v.familyMonthlyYuan).toBeGreaterThan(0);
  const html = ev(g, 'marry364CardHTML()');
  expect(html).toContain('共同生活支出回看');
  expect(html).not.toContain('亲手求婚');
  const r = propose(g);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('familyConflict');
  expect(r.msg).toContain('只回看共同生活支出');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
});

test('和平分开两步确认：先问一句什么都不变，确认后恋爱与家里两本账一并收尾', () => {
  const g = fresh();
  const p = together(g, singlesOf(g)[0]);
  propose(g);
  J(g, 'marry364Register()');
  J(g, "marry364Share('half')");
  const bank0 = bankC(g);
  const before = snap(g);
  const ask = J(g, 'marry364Separate()');
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const r = J(g, 'marry364Separate(true)');
  expect(r.ok).toBe(true);
  expect(r.wasMarried).toBe(true);
  expect(r.costYuan).toBe(0);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  expect(view(g).stage).toBe('none');
  expect(J(g, 'romance356View()').partner).toBeNull();
  const life = J(g, 'fdrLifeOverview()');
  expect(life.family.spouse).toBe(false);
  expect(life.members.find(m => m.role === 'spouse')).toBeUndefined();
  const after = people(g).find(x => x.personId === p.personId);
  expect(after.mem[0].text).toContain('和平分开');
  expect(view(g).history[0].kind).toBe('separate');
  // 没定下来时分开拒绝
  expect(J(g, 'marry364Separate(true)').ok).toBe(false);

  // 定下来还没领证，也可以和平放下
  const g2 = fresh();
  together(g2, singlesOf(g2)[0]);
  propose(g2);
  expect(J(g2, 'marry364Separate()').needConfirm).toBe(true);
  const r2 = J(g2, 'marry364Separate(true)');
  expect(r2.ok).toBe(true);
  expect(r2.wasMarried).toBe(false);
  expect(view(g2).stage).toBe('none');
  expect(J(g2, 'romance356View()').partner).toBeNull();
});

test('Restore 清洗：坏档收回界内、旧档清残留不串档', () => {
  const g = fresh();
  const p = together(g, singlesOf(g)[0]);
  propose(g);
  J(g, 'marry364Register()');
  const saved = J(g, 'GAME.state.cross.marry364');
  const dirty = JSON.parse(JSON.stringify(saved));
  dirty.spouse.registeredDay = 999999;
  dirty.spouse.weddingDay = 999999;
  dirty.spouse.weddingTier = 'moon';
  dirty.spouse.weddingCostYuan = 1e12;
  dirty.spouse.shareMode = 'hack';
  dirty.cooldowns = { '__proto__': 999999, soc12345678: 999999, bad: 10 };
  dirty.history.push({ day: 999999, personId: 'x', name: '假', kind: 'hack', text: '假事' });
  dirty.stats.costTotal = -5;
  dirty.extra = { hack: 1 };
  ev(g, `marry364Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.marry364');
  expect(st.stage).toBe('married');
  expect(st.spouse.personId).toBe(p.personId);
  expect(st.spouse.registeredDay).toBeLessThanOrEqual(ev(g, 'GAME.state.time.day'));
  expect(st.spouse.weddingTier).toBe('');
  expect(st.spouse.weddingCostYuan).toBe(0);
  expect(st.spouse.shareMode).toBe('');
  expect(Object.keys(st.cooldowns)).not.toContain('__proto__');
  expect(st.cooldowns.bad).toBeUndefined();
  expect(st.cooldowns.soc12345678)
    .toBeLessThanOrEqual(ev(g, 'GAME.state.time.day') + 365);
  expect(st.history.every(h => h.kind !== 'hack')).toBe(true);
  expect(st.stats.costTotal).toBe(0);
  expect(st.extra).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 假家人整格收走
  ev(g, `marry364Restore({ stage: 'married',
    spouse: { personId: 'nope', name: '假人' }, cooldowns: {} })`);
  expect(view(g).stage).toBe('none');
  expect(view(g).spouse).toBeNull();
  // 旧档传 undefined 清残留
  ev(g, 'marry364Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).stage).toBe('none');
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形够大', () => {
  const g = fresh();
  together(g, singlesOf(g)[0]);
  const msgs = [ev(g, 'marry364CardHTML()')];
  msgs.push(propose(g).msg);
  msgs.push(ev(g, 'marry364CardHTML()'));
  msgs.push(J(g, 'marry364Register()').msg);
  msgs.push(ev(g, 'marry364CardHTML()'));
  msgs.push(J(g, "marry364Wedding('small')").msg);
  msgs.push(J(g, "marry364Share('half')").msg);
  msgs.push(ev(g, 'marry364CardHTML()'));
  msgs.push(J(g, 'marry364Separate()').msg);
  msgs.push(J(g, 'marry364Separate(true)').msg);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '好感度', '亲密度', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const g2 = fresh();
  together(g2, singlesOf(g2)[0]);
  const html = ev(g2, 'marry364CardHTML()');
  expect(html).toContain('♥ 亲手求婚');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('#F7EEDB');
});

test('按钮绑定与挂载：Bind 求婚办得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  together(g, singlesOf(g)[0]);
  ev(g, `var __handlers = [];
    var __root = { querySelectorAll: function () {
      return [{ getAttribute: function () { return 'propose'; },
        addEventListener: function (evName, fn) { __handlers.push(fn); } }];
    } };
    var __redraws = 0;
    marry364Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers[0]();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(view(g).stage).toBe('engaged');
  expect(cash(g)).toBe(500000);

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
    var __mounted = marry364Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('成家这一步');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('marry364Box');
  expect(ev(g2, '__box.innerHTML')).toContain('marry364-card');
  expect(snap(g2)).toEqual(before);
});
