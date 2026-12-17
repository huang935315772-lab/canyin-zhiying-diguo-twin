/* twin v3.50 · 认识身边的人（social350.js）：社交个人生活第一步。
 * 首家营业店门口约十二位具名街坊读既有名册不编人，人格档案
 * 确定性派生；五维关系生活化呈现；聊天免费、请咖啡 ¥38、请
 * 吃饭 ¥168 只扣个人账户绝不扣公司现金；同一人同一件事一天
 * 一次、单次封顶、按性格差异化反应；每次来往留记忆可回看；
 * 行当里的人处成朋友后聊天偶尔捎来租赁/竞争/供应链消息，
 * 有真有假明说自己掂量，只记录不送钱不改经营账；懒种子只看
 * 不落键、读档强制覆盖清洗防串档、开局零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

function fresh(withRoster = true) {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  if (withRoster) load(g, 'pop-near-ops.js');
  load(g, 'social350.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', revenue: 5800 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮',
      status: '营业中', revenue: 3200 }
  ];
  GAME.state.money.cash = 500000;`);
  return g;
}
const people = g => J(g, 'social350People()');
const bankC = g => ev(g, '_fdrBankC()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.social350)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  social350: (GAME.state.cross && GAME.state.cross.social350) || null,
  stores: GAME.state.stores.list })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const interact = (g, id, act) => J(g, `social350Interact('${id}', '${act}')`);

test('只看不落键：看人、看卡、看消息都不落键不动账，开局零变化', () => {
  const g = fresh();
  const before = snap(g);
  const bank0 = bankC(g);
  const v = people(g);
  expect(v.known).toBe(true);
  expect(v.people.length).toBe(12);
  expect(v.text).toContain('认得12位街坊');
  const html = ev(g, 'social350CardHTML()');
  expect(html).toContain('认识的人');
  expect(J(g, 'social350Tips()')).toEqual([]);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank0);
  // 同店同人稳定：编号与人格每次打开都一样
  const again = people(g);
  expect(again.people.map(p => p.personId)).toEqual(v.people.map(p => p.personId));
  expect(again.people.map(p => p.persona)).toEqual(v.people.map(p => p.persona));
  for (const p of v.people) {
    expect(p.personId).toMatch(/^soc[0-9a-f]{8}$/);
    expect(['外向', '慢热', '内向']).toContain(p.persona.social);
    expect(['节俭', '适中', '大方']).toContain(p.persona.spend);
    expect(p.persona.interests.length).toBe(2);
    expect(p.persona.values).toBeTruthy();
    expect(p.persona.mood).toContain('近来');
    expect(p.persona.kin).toBeTruthy();
    for (const k of ['familiar', 'trust', 'intimate', 'liking', 'conflict']) {
      expect(p.rel[k]).toBeGreaterThanOrEqual(0);
      expect(p.rel[k]).toBeLessThanOrEqual(100);
    }
    expect(['还不太熟', '面熟', '朋友', '好友', '有些芥蒂']).toContain(p.stageName);
    expect(p.mem).toEqual([]);
    expect(p.met).toBe(false);
  }
  // 名册里确有行当里的人（店主/摊主/销售等），消息通道有着落
  expect(v.people.some(p => p.industry)).toBe(true);
});

test('名册暂缺明说不编人：没拼名册、没营业店都拒绝零副作用', () => {
  const g = fresh(false);
  const v = people(g);
  expect(v.known).toBe(false);
  expect(v.people).toEqual([]);
  expect(v.text).toContain('还没认全');
  expect(ev(g, 'social350CardHTML()')).toContain('还没认全');
  const r = interact(g, 'soc12345678', 'chat');
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  const g2 = fresh();
  ev(g2, `GAME.state.stores.list.forEach(s => { s.status = '筹备中'; });`);
  expect(people(g2).known).toBe(false);
  expect(people(g2).text).toContain('还没有营业的店');
  expect(hasKey(g2)).toBe(false);
});

test('聊天落键不花钱：关系涨、记忆留、个人与公司账都不动', () => {
  const g = fresh();
  const p0 = people(g).people[0];
  const bank0 = bankC(g);
  const r = interact(g, p0.personId, 'chat');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(0);
  expect(r.deltas.familiar).toBeGreaterThan(0);
  expect(hasKey(g)).toBe(true);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  const p1 = people(g).people.find(p => p.personId === p0.personId);
  expect(p1.met).toBe(true);
  expect(p1.rel.familiar).toBe(p0.rel.familiar + r.deltas.familiar);
  expect(p1.mem.length).toBe(1);
  expect(p1.mem[0].text).toContain(p0.name);
  expect(p1.mem[0].dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  // 卡片详情回看记忆与程度词
  const html = ev(g, `social350CardHTML('${p0.personId}')`);
  expect(html).toContain('一起经历过的事');
  expect(html).toContain(p1.mem[0].dateTxt);
  expect(html).toContain('熟悉：');
  expect(html).not.toMatch(/熟悉：\d/); // 详情给程度词，不甩数字
});

test('请客只扣个人账户：咖啡¥38、吃饭¥168，公司现金一分不动', () => {
  const g = fresh();
  const [a, b] = people(g).people;
  const bank0 = bankC(g);
  const r1 = interact(g, a.personId, 'coffee');
  expect(r1.ok).toBe(true);
  expect(r1.msg).toContain('个人账户¥38');
  expect(bankC(g)).toBe(bank0 - 3800);
  expect(cash(g)).toBe(500000);
  const r2 = interact(g, b.personId, 'meal');
  expect(r2.ok).toBe(true);
  expect(r2.msg).toContain('个人账户¥168');
  expect(bankC(g)).toBe(bank0 - 3800 - 16800);
  expect(cash(g)).toBe(500000);
  const st = J(g, 'GAME.state.cross.social350');
  expect(st.stats).toMatchObject({ coffees: 1, meals: 1, costTotal: 206 });
});

test('拒绝零副作用：假人、假动作、余额不足都不落键不扣钱', () => {
  const g = fresh();
  const bank0 = bankC(g);
  expect(interact(g, 'socdeadbeef', 'chat').ok).toBe(false);
  expect(interact(g, '__proto__', 'chat').ok).toBe(false);
  const p = people(g).people[0];
  expect(interact(g, p.personId, 'gift').ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(bankC(g)).toBe(bank0);
  // 个人账户只剩 ¥10：请吃饭被拒，不落键、不扣钱、不动公司账
  ev(g, 'capState().accounts.founder.bankC = 1000;');
  const r = interact(g, p.personId, 'meal');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('balance');
  expect(r.msg).toContain('不能动公司的钱');
  expect(hasKey(g)).toBe(false);
  expect(bankC(g)).toBe(1000);
  expect(cash(g)).toBe(500000);
  // 已有关系账时拒绝也不改账
  expect(interact(g, p.personId, 'chat').ok).toBe(true);
  const before = snap(g);
  expect(interact(g, 'socdeadbeef', 'coffee').ok).toBe(false);
  expect(interact(g, p.personId, 'meal').ok).toBe(false); // 余额仍不足
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(1000);
});

test('每日防刷：同一人同一件事一天一次，换件事与隔天照常', () => {
  const g = fresh();
  const p = people(g).people[0];
  expect(interact(g, p.personId, 'chat').ok).toBe(true);
  const again = interact(g, p.personId, 'chat');
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('today');
  expect(again.msg).toContain('明天再约');
  // 同一天换一件事可以，换一个人聊也可以
  expect(interact(g, p.personId, 'coffee').ok).toBe(true);
  const q = people(g).people[1];
  expect(interact(g, q.personId, 'chat').ok).toBe(true);
  // 咖啡同日再请也被拦，且不重复扣钱
  const bank1 = bankC(g);
  expect(interact(g, p.personId, 'coffee').ok).toBe(false);
  expect(bankC(g)).toBe(bank1);
  adv(g, 1);
  expect(interact(g, p.personId, 'chat').ok).toBe(true);
  expect(interact(g, p.personId, 'coffee').ok).toBe(true);
});

test('五维封顶与单次封顶：贴顶来往不越界，芥蒂不跌破零', () => {
  const g = fresh();
  const p = people(g).people[0];
  put(g, '__saved', {
    v: 1, seq: 9, engagedDay: 200, lastTipDay: 0,
    rel: { [p.personId]: { familiar: 99, trust: 98, intimate: 97, liking: 99,
      conflict: 1, metDay: 200, last: {}, mem: [] } },
    tips: [], stats: { chats: 9, coffees: 0, meals: 0, costTotal: 0 },
  });
  ev(g, 'social350Restore(__saved);');
  const r = interact(g, p.personId, 'meal');
  expect(r.ok).toBe(true);
  for (const k of ['familiar', 'trust', 'intimate', 'liking', 'conflict']) {
    expect(Math.abs(r.deltas[k])).toBeLessThanOrEqual(8);
    expect(r.person.rel[k]).toBeGreaterThanOrEqual(0);
    expect(r.person.rel[k]).toBeLessThanOrEqual(100);
  }
  expect(r.person.rel.familiar).toBe(100);
  expect(r.person.rel.conflict).toBeGreaterThanOrEqual(0);
  expect(r.person.stageName).toBe('好友');
});

test('性格差异化：外向聊得熟、内向慢热，节俭的人请吃饭提醒别破费', () => {
  const g = fresh();
  const list = people(g).people;
  const out = list.find(p => p.persona.social === '外向');
  const shy = list.find(p => p.persona.social === '内向');
  const frugal = list.find(p => p.persona.spend === '节俭');
  const generous = list.find(p => p.persona.spend === '大方');
  expect(out && shy && frugal && generous).toBeTruthy();
  const rOut = interact(g, out.personId, 'chat');
  const rShy = interact(g, shy.personId, 'chat');
  expect(rOut.deltas.familiar).toBeGreaterThan(rShy.deltas.familiar);
  const rFrugal = interact(g, frugal.personId, 'meal');
  const rGen = interact(g, generous.personId, 'meal');
  expect(rFrugal.deltas.liking).toBeLessThan(rGen.deltas.liking);
  expect(rFrugal.msg).toContain('别破费');
  expect(rGen.msg).not.toContain('别破费');
});

test('记忆留存：连聊十天只留最近八条，新的在前', () => {
  const g = fresh();
  const p = people(g).people[0];
  for (let i = 0; i < 10; i++) {
    expect(interact(g, p.personId, 'chat').ok).toBe(true);
    adv(g, 1);
  }
  const p1 = people(g).people.find(x => x.personId === p.personId);
  expect(p1.mem.length).toBe(8);
  expect(p1.mem[0].day).toBeGreaterThan(p1.mem[7].day);
  for (const m of p1.mem) expect(m.dateTxt).toMatch(/年.*月.*日/);
});

test('Restore 清洗防串档：原型键与坏数据收回界内，旧档清残留', () => {
  const g = fresh();
  const p = people(g).people[0];
  expect(interact(g, p.personId, 'chat').ok).toBe(true);
  // 旧档 undefined：残留删干净，关系回初值
  ev(g, 'social350Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(people(g).people[0].met).toBe(false);
  // 坏档：原型键、假人、天文数、假动作、未来日子、多余格子
  ev(g, `social350Restore(JSON.parse(JSON.stringify({
    v: 99, seq: 1e12, engagedDay: 99999, lastTipDay: 99999, junk: 'x',
    rel: {
      '__proto__': { familiar: 100 },
      'soczzzzzzzz': { familiar: 100 },
      '${p.personId}': { familiar: 9999, trust: -50, intimate: '高', liking: 60,
        conflict: 9999, metDay: 99999, last: { chat: 99999, gift: 1 },
        mem: [{ day: 99999, text: '聊过' }, { day: 1 }, 'junk'] }
    },
    tips: [{ day: 99999, personId: '__proto__', from: '某人', kind: 'lease', text: '铺子' },
           { day: 1, from: '某人', kind: 'money', text: '送钱' }],
    stats: { chats: -3, coffees: 1e9, meals: 2, costTotal: -1 }
  })));`);
  const st = J(g, 'GAME.state.cross.social350');
  expect(Object.keys(st)).not.toContain('junk');
  expect(Object.keys(st.rel)).toEqual([p.personId]);
  expect(st.rel[p.personId]).toMatchObject({ familiar: 100, trust: 0, liking: 60, conflict: 100 });
  expect(st.rel[p.personId].last).not.toHaveProperty('gift');
  expect(st.rel[p.personId].mem.length).toBe(1);
  expect(st.tips.length).toBe(1);
  expect(st.tips[0].personId).toBe('');
  expect(st.stats.chats).toBe(0);
  expect({}.polluted).toBeUndefined();
  // 芥蒂拉满时阶段明说有芥蒂
  expect(people(g).people[0].stageName).toBe('有些芥蒂');
  // 换一份存档是覆盖不是合并
  put(g, '__other', { v: 1, seq: 0, engagedDay: 214, rel: {}, tips: [],
    lastTipDay: 0, stats: { chats: 0, coffees: 0, meals: 0, costTotal: 0 } });
  ev(g, 'social350Restore(__other);');
  expect(J(g, 'GAME.state.cross.social350').rel).toEqual({});
  expect(people(g).people[0].stageName).not.toBe('有些芥蒂');
});

test('人脉捎话：行当朋友聊天带回消息，冷却数日，只记录不动账', () => {
  const g = fresh();
  const ind = people(g).people.find(p => p.industry);
  expect(ind).toBeTruthy();
  // 先处成朋友（读档注入高关系，模拟多日来往后的样子）
  put(g, '__saved', {
    v: 1, seq: 20, engagedDay: 200, lastTipDay: 0,
    rel: { [ind.personId]: { familiar: 70, trust: 60, intimate: 40, liking: 65,
      conflict: 0, metDay: 200, last: {}, mem: [] } },
    tips: [], stats: { chats: 20, coffees: 0, meals: 0, costTotal: 0 },
  });
  ev(g, 'social350Restore(__saved);');
  expect(['朋友', '好友']).toContain(
    people(g).people.find(p => p.personId === ind.personId).stageName);
  const bank0 = bankC(g);
  let tip = null;
  for (let i = 0; i < 12 && !tip; i++) {
    const r = interact(g, ind.personId, 'chat');
    expect(r.ok).toBe(true);
    tip = r.tip;
    if (!tip) adv(g, 1);
  }
  expect(tip).toBeTruthy();
  expect(tip.from).toBe(ind.name);
  expect(['lease', 'rival', 'supply']).toContain(tip.kind);
  expect(tip.text).toMatch(/未必准|有真有假|自己掂量|真假/);
  expect(tip.dateTxt).toMatch(/年.*月.*日/);
  const tips = J(g, 'social350Tips()');
  expect(tips.length).toBe(1);
  expect(tips[0].text).toBe(tip.text);
  // 消息只记录：个人与公司账、门店营收都不动
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  expect(ev(g, 'GAME.state.stores.list[0].revenue')).toBe(5800);
  // 冷却内再聊不连着捎话
  for (let i = 0; i < 3; i++) {
    adv(g, 1);
    expect(interact(g, ind.personId, 'chat').tip).toBeNull();
  }
  expect(J(g, 'social350Tips()').length).toBe(1);
  // 卡片上摆得出捎来的话，并明说有真有假
  const html = ev(g, 'social350CardHTML()');
  expect(html).toContain('朋友捎来的话');
  expect(html).toContain('有真有假');
});

test('不沾行当的朋友不捎经营消息；没处成朋友也不捎', () => {
  const g = fresh();
  const list = people(g).people;
  const plain = list.find(p => !p.industry);
  const ind = list.find(p => p.industry);
  put(g, '__saved', {
    v: 1, seq: 20, engagedDay: 200, lastTipDay: 0,
    rel: { [plain.personId]: { familiar: 80, trust: 70, intimate: 50, liking: 75,
      conflict: 0, metDay: 200, last: {}, mem: [] } },
    tips: [], stats: { chats: 20, coffees: 0, meals: 0, costTotal: 0 },
  });
  ev(g, 'social350Restore(__saved);');
  for (let i = 0; i < 6; i++) {
    expect(interact(g, plain.personId, 'chat').tip).toBeNull();
    adv(g, 1);
  }
  // 行当里的人但还没处成朋友：聊天不捎话
  for (let i = 0; i < 3; i++) {
    const r = interact(g, ind.personId, 'chat');
    if (r.person.stage === 'friend' || r.person.stage === 'close') break;
    expect(r.tip).toBeNull();
    adv(g, 1);
  }
  expect(J(g, 'social350Tips()')).toEqual([]);
});

test('卡片文案说人话：认识的人、按钮够大、无架构术语、店名转义', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list[0].name = '行无疆·<script>店';`);
  const p = people(g).people[0];
  const html = ev(g, `social350CardHTML('${p.personId}')`);
  expect(html).toContain('认识的人');
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<script>店');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('请喝咖啡 ¥38');
  expect(html).toContain('请吃饭 ¥168');
  expect(html).toContain('聊天（不花钱）');
  expect(html).toContain('个人账户');
  expect(html).toContain(p.stageMark + ' ' + p.stageName); // 状态带字带形
  for (const w of ['引擎', '模型', '状态机', '好感度', '公式', '工作台',
    '功能清单', '模块', '系数', '五维']) {
    expect(html, w).not.toContain(w);
  }
});

test('点人展开与按钮来往：Bind 绑得上，Mount 摆得上且不动账', () => {
  const g = fresh();
  const p = people(g).people[0];
  ev(g, `var __handlers = {};
    function __btn(attr, val) {
      return { getAttribute: function () { return val; },
        addEventListener: function (evName, fn) { __handlers[attr + ':' + val] = fn; } };
    }
    var __root = { querySelectorAll: function (sel) {
      if (sel === '[data-soc350-person]') return [__btn('person', '${p.personId}')];
      if (sel === '[data-soc350-act]') return [__btn('act', '${p.personId}|chat')];
      return [];
    } };
    var __redraws = 0;
    social350Bind(__root, function () { __redraws++; });`);
  // 点人展开详情
  ev(g, `__handlers['person:${p.personId}']();`);
  expect(ev(g, '__redraws')).toBe(1);
  expect(ev(g, 'social350CardHTML()')).toContain('还没正经聊过');
  // 点聊天按钮真来往并留话
  ev(g, `__handlers['act:${p.personId}|chat']();`);
  expect(ev(g, '__redraws')).toBe(2);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, 'social350CardHTML()')).toContain('一起经历过的事');
  // Mount：往页面摆卡，只看不落新键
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
    var __mounted = social350Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('认识的人');
  expect(ev(g2, '__box.innerHTML')).toContain('认识的人');
  expect(snap(g2)).toEqual(before);
});
