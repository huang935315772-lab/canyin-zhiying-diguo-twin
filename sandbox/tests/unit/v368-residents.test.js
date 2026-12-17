/* twin v3.68 · 街坊一周的日子（residents368.js）：居民线一步。
 * 读认识的人与店门口街坊册现账，摆几位街坊的营生时段、收
 * 入档、家里几口、常去哪家店与口味，读不到明说暂缺；亲手
 * 请一位街坊到店里坐坐聊聊近况，小额真扣公司现金一处出口
 * 留凭证、一天一位同一位隔些日子、回应看性子交情确定性、
 * 记忆写回认识的人账守卫透传；回看近一个月请过几位花多
 * 少。不给来客与营收加成；拒绝零副作用；只看不落键、读档
 * 清洗防串档。 */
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

function fresh(withPeople = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withPeople) {
    load(g, 'pop-near-ops.js');
    load(g, 'social350.js');
  }
  load(g, 'residents368.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', revenue: 5800 }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];`);
  return g;
}
const view = g => J(g, 'residents368View()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.residents368)');
const invite = (g, id) => J(g, `residents368Invite(${JSON.stringify(id)})`);
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  revenue: GAME.state.stores.list[0].revenue,
  residents368: (GAME.state.cross && GAME.state.cross.residents368) || null,
  social350: (GAME.state.cross && GAME.state.cross.social350) || null,
  founderLife: GAME.state.founderLife || null })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('只看不落键：摆几位街坊一周的日子，字段认现账、看卡不动账', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.storeName).toBe('行无疆·广州1店');
  expect(v.knownCount).toBeGreaterThanOrEqual(6);
  expect(v.people.length).toBe(6);
  expect(v.inviteCostYuan).toBe(60);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  // 一类身份先摆一位，不重样
  expect(new Set(v.people.map(p => p.personId)).size).toBe(6);
  for (const p of v.people) {
    expect(p.workTxt).toContain('营生是');
    expect(p.workTxt).toContain('多半在店附近');
    expect(p.weekTxt).toContain('一周里常在');
    expect(p.weekTxt).toContain('今天');
    expect(p.incomeName).toMatch(/^收入/);
    expect(p.incomeTxt).toContain('一顿饭舍得花约¥');
    expect(p.householdTxt).toMatch(/家里\d口人|还没聊清/);
    expect(p.hauntTxt).toContain('行无疆·广州1店');
    expect(p.tasteTxt).toContain('爱吃');
    expect(p.ready).toBe(true);
    expect(p.readyTxt).toBe('今天就可以请');
  }
  expect(v.review.recent).toEqual({ times: 0, people: 0, costYuan: 0 });
  expect(v.review.text).toContain('近一个月还没请街坊');
  const html = ev(g, 'residents368CardHTML()');
  expect(html).toContain('几位街坊一周的日子');
  expect(html).toContain('近一个月请街坊');
  expect(html).toContain('data-residents368-invite=');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('到店里坐坐 ¥60');
  // 界面文案只写游戏世界的事
  for (const bad of ['引擎', '模型', '状态机', '系数', '加成', '工作台', '第214天']) {
    expect(html).not.toContain(bad);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('账读不到明说还没认全：无街坊账时看与请都零副作用', () => {
  const g = fresh(false);
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(false);
  expect(v.people).toEqual([]);
  expect(v.text).toContain('还没认全');
  const r = invite(g, 'soc1234abcd');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('unknown');
  expect(r.msg).toContain('还没认全');
  const html = ev(g, 'residents368CardHTML()');
  expect(html).not.toContain('data-residents368-invite=');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('某一项读不到明说暂缺不编数：现账缺字段逐项暂缺', () => {
  const g = fresh();
  ev(g, `social350People = function () { return { known: true, storeId: 1,
    storeName: '行无疆·广州1店', people: [{ personId: 'soc00000001',
      name: '阿珍', kindId: 'office', kindName: '上班族', job: '',
      ageBand: '', family: '', slot: '', diet: '', relation: '',
      persona: { social: '慢热', temper: '理性', spend: '适中', mood: '' },
      rel: { familiar: 30, trust: 20, intimate: 10, liking: 30, conflict: 0 },
      stageName: '面熟', stageMark: '◐' }] }; };
    popNearRosterOf = function () { return null; };`);
  const v = view(g);
  expect(v.known).toBe(true);
  const p = v.people[0];
  expect(p.workTxt).toContain('暂缺');
  expect(p.weekTxt).toContain('暂缺');
  expect(p.incomeName).toBeNull();
  expect(p.incomeTxt).toContain('收入档暂缺');
  expect(p.incomeTxt).toContain('不编数');
  expect(p.householdCount).toBeNull();
  expect(p.householdTxt).toContain('暂缺');
  expect(p.hauntTxt).toContain('暂缺');
  expect(p.tasteTxt).toContain('暂缺');
  expect(hasKey(g)).toBe(false);
});

test('请街坊坐坐：真扣公司现金一处留凭证、记忆写回关系账、个人账不动', () => {
  const g = fresh();
  const p = view(g).people[0];
  const founderBefore = snap(g).founderLife;
  const r = invite(g, p.personId);
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(60);
  expect(['warm', 'plain', 'quiet']).toContain(r.warmth);
  expect(r.msg).toContain('花了公司现金¥60');
  expect(r.msg).toContain('没动你个人账户');
  expect(r.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(cash(g)).toBe(500000 - 60);
  expect(snap(g).founderLife).toEqual(founderBefore);
  expect(snap(g).revenue).toBe(5800); // 不给营收添好处
  // 凭证落在公司总账里
  const journal = J(g, 'GAME.state.money.journal');
  const voucher = journal.find(e => e.memo && e.memo.includes('请街坊' + p.name));
  expect(voucher).toBeTruthy();
  expect(voucher.amountC).toBe(-6000);
  expect(voucher.bizRef.type).toBe('residents368');
  // 共同经历写回认识的人那本账
  const after = J(g, 'social350People()').people
    .find(x => x.personId === p.personId);
  expect(after.mem[0].text).toContain('请' + p.name + '到行无疆·广州1店坐了坐');
  expect(after.mem[0].dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  for (const k of ['familiar', 'trust', 'intimate', 'liking', 'conflict']) {
    expect(Math.abs(r.deltas[k])).toBeLessThanOrEqual(8);
  }
  expect(r.deltas.familiar).toBeGreaterThan(0);
  const v = view(g);
  expect(v.history[0].personId).toBe(p.personId);
  expect(v.history[0].costYuan).toBe(60);
  expect(v.review.recent).toEqual({ times: 1, people: 1, costYuan: 60 });
  expect(v.review.text).toContain('近一个月请过1位街坊');
  expect(v.review.text).toContain('花了¥60');
});

test('回应确定性：同一位街坊同一副交情，两局回应与增减一模一样', () => {
  const a = fresh(); const b = fresh();
  const pa = view(a).people[1];
  const pb = view(b).people[1];
  expect(pb.personId).toBe(pa.personId);
  const ra = invite(a, pa.personId);
  const rb = invite(b, pb.personId);
  expect(ra.ok && rb.ok).toBe(true);
  expect(rb.warmth).toBe(ra.warmth);
  expect(rb.msg).toBe(ra.msg);
  expect(rb.deltas).toEqual(ra.deltas);
});

test('规矩：一天一位、同一位隔十四天、假人拒绝，统统零副作用', () => {
  const g = fresh();
  const [p1, p2] = view(g).people;
  expect(invite(g, p1.personId).ok).toBe(true);
  let before = snap(g);
  let r = invite(g, p2.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('sameDay');
  expect(snap(g)).toEqual(before);
  // 第二天换一位可以，同一位还在冷却
  adv(g, 1);
  before = snap(g);
  r = invite(g, p1.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cooldown');
  expect(r.msg).toContain('之后再请这位');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(before);
  expect(invite(g, p2.personId).ok).toBe(true);
  expect(cash(g)).toBe(500000 - 120);
  // 隔满十四天同一位再请
  adv(g, 13);
  expect(invite(g, p1.personId).ok).toBe(true);
  expect(cash(g)).toBe(500000 - 180);
  // 假人与坏键
  adv(g, 1);
  before = snap(g);
  for (const bad of ['__proto__', 'constructor', 'socffffffff', '', null, 42]) {
    r = invite(g, bad);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('person');
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, "residents368Act('dance', 1)").ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('现金不够或账没对上婉拒：钱不动、不落键、不记来往', () => {
  const g = fresh();
  const p = view(g).people[0];
  ev(g, 'GAME.state.money.cash = 59;');
  let before = snap(g);
  let r = invite(g, p.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('balance');
  expect(r.msg).toContain('还差¥1');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  ev(g, 'GAME.state.money.cash = 500000; GAME.mut.money.spend = undefined;');
  before = snap(g);
  r = invite(g, p.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(r.msg).toContain('钱一分没动');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('记忆写回守卫透传：有现成出口就走它，写不下退钱不留半截账', () => {
  const g = fresh();
  const p = view(g).people[0];
  ev(g, `globalThis.__pass = 0;
    _mar364WriteRel = function (person, deltas, memText, today) {
      globalThis.__pass += 1;
      return { familiar: 1, trust: 1, intimate: 0, liking: 1, conflict: 0 };
    };`);
  const r = invite(g, p.personId);
  expect(r.ok).toBe(true);
  expect(ev(g, 'globalThis.__pass')).toBe(1);
  expect(r.deltas.familiar).toBe(1);
  expect(cash(g)).toBe(500000 - 60);

  const g2 = fresh();
  const p2 = view(g2).people[0];
  ev(g2, '_mar364WriteRel = function () { return null; };');
  const before = snap(g2);
  const r2 = invite(g2, p2.personId);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('state');
  expect(r2.msg).toContain('钱已经退回公司现金');
  expect(cash(g2)).toBe(500000);
  expect(hasKey(g2)).toBe(false);
  expect(snap(g2).social350).toEqual(before.social350);
  expect(snap(g2).residents368).toBeNull();
});

test('回看近一个月：请过几位花多少，过了月进对照那一格', () => {
  const g = fresh();
  const [p1, p2] = view(g).people;
  expect(invite(g, p1.personId).ok).toBe(true);
  adv(g, 1);
  expect(invite(g, p2.personId).ok).toBe(true);
  let v = view(g);
  expect(v.review.recent).toEqual({ times: 2, people: 2, costYuan: 120 });
  adv(g, 31);
  v = view(g);
  expect(v.review.recent).toEqual({ times: 0, people: 0, costYuan: 0 });
  expect(v.review.earlier).toEqual({ times: 2, people: 2, costYuan: 120 });
  expect(v.review.text).toContain('再往前一个月请过2位');
  expect(v.review.text).toContain('花了¥120');
  expect(v.history.length).toBe(2);
});

test('读档清洗坏档防串档：原型键未来日子天文数收回界内，旧档清残留', () => {
  const g = fresh();
  const p = view(g).people[0];
  expect(invite(g, p.personId).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.residents368');
  // 旧档没有这一格：清掉残留，不串档
  ev(g, 'residents368Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(view(g).review.recent.times).toBe(0);
  // 好档读回照旧
  ev(g, `residents368Restore(${JSON.stringify(saved)});`);
  expect(view(g).review.recent).toEqual({ times: 1, people: 1, costYuan: 60 });
  // 坏档清洗
  const today = ev(g, 'GAME.state.time.day');
  ev(g, `residents368Restore({ v: 9, seq: 1e12, startedDay: ${today + 500},
    lastInviteDay: ${today + 500},
    lastInvite: { '__proto__': ${today}, 'soc1234abcd': ${today + 500},
      'bad': ${today} },
    history: [{ day: ${today + 500}, personId: 'soc1234abcd', name: '某人',
        storeName: '店', warmth: 'hot', text: '坐了坐', costYuan: 1e12 },
      { day: ${today}, personId: '__proto__', text: '坏人', costYuan: 60 },
      'junk'],
    stats: { invites: 1e12, costTotal: -5 }, extra: 'x' });`);
  const st = J(g, 'GAME.state.cross.residents368');
  expect(st.v).toBe(1);
  expect(st.extra).toBeUndefined();
  expect(st.lastInviteDay).toBeLessThanOrEqual(today);
  expect(Object.keys(st.lastInvite)).toEqual(['soc1234abcd']);
  expect(st.lastInvite.soc1234abcd).toBeLessThanOrEqual(today);
  expect(st.history.length).toBe(1);
  expect(st.history[0].day).toBeLessThanOrEqual(today);
  expect(st.history[0].warmth).toBe('plain');
  expect(st.history[0].costYuan).toBeLessThanOrEqual(100000);
  expect(st.stats.costTotal).toBe(0);
  expect({}.polluted).toBeUndefined();
  // 无参只看不改
  const before = snap(g);
  ev(g, 'residents368Restore();');
  expect(snap(g)).toEqual(before);
});

test('卡片按钮绑定防双办、挂载守卫、名字转义不串版', () => {
  const g = fresh();
  ev(g, `social350People = function () { return { known: true, storeId: 1,
    storeName: '<b>店</b>', people: [{ personId: 'soc00000002',
      name: '<script>x</script>', kindId: 'office', kindName: '上班族',
      job: '会计', ageBand: '26–35岁', family: '三口之家',
      slot: '工作日午市', diet: '粤菜', relation: '常客',
      persona: { social: '外向', temper: '感性', spend: '适中', mood: '' },
      rel: { familiar: 60, trust: 50, intimate: 30, liking: 60, conflict: 0 },
      stageName: '朋友', stageMark: '●' }] }; };
    popNearRosterOf = function () { return null; };`);
  const html = ev(g, 'residents368CardHTML()');
  expect(html).not.toContain('<script>x</script>');
  expect(html).toContain('&lt;script&gt;');
  expect(html).toContain('家里3口人（三口之家）');
  // 假按钮：绑两次只办一遍
  const clicked = ev(g, `var btn = { attrs: { 'data-residents368-invite': 'soc00000002' },
      handlers: [],
      getAttribute: function (k) { return this.attrs[k]; },
      addEventListener: function (t, f) { this.handlers.push(f); } };
    var root = { innerHTML: '', querySelectorAll: function () { return [btn]; } };
    residents368Bind(root, function () {});
    residents368Bind(root, function () {});
    btn.handlers.forEach(function (f) { f(); });
    btn.handlers.length;`);
  expect(clicked).toBe(1);
  expect(cash(g)).toBe(500000 - 60);
  expect(ev(g, 'residents368Mount(null)')).toBe(false);
  expect(ev(g, "residents368Act('invite', 'soc00000002')").ok).toBe(false);
  expect(cash(g)).toBe(500000 - 60); // 同日再点不重复扣
});

test('源码守界：不另造来客营收好处，钱只经公司总账一处出口', () => {
  const src = fs.readFileSync(path.join(SB, 'residents368.js'), 'utf8');
  for (const bad of ['TrafficFactor', 'trafficFactor', 'revenueFactor',
    'GAME.state.money.cash -=', 'GAME.state.money.cash +=',
    '_fdrBankAddC', 'Math.random']) {
    expect(src).not.toContain(bad);
  }
  expect(src.match(/GAME\.mut\.money\.spend\(/g).length).toBe(1);
  expect(src).toContain("bizRef: { type: 'residents368'");
});
