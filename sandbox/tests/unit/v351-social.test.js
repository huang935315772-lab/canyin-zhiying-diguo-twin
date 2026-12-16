/* twin v3.51 · 去城里走走（social351.js）：社交个人生活第二步。
 * 街角咖啡馆与社区公园两处公共生活场所，在场的人从 v3.50
 * 街坊里按日轮换、同日稳定、两处不重人；天气守卫读
 * cityWeather，雨雪雾时公园人少咖啡馆人多、读不到明说看
 * 不清不编；公园散步免费、咖啡馆小聚 ¥58、送小礼物 ¥88
 * 按兴趣挑（节俭者克制、贵重适得其反轻微）、把话说开有
 * 芥蒂才修复；每人每样一天一次、单次五维封顶八分、共同
 * 经历进 v3.50 关系账；只扣个人账户绝不动公司钱；懒种子
 * 只看不落键、拒绝零副作用、读档强制覆盖清洗防串档。 */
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
  load(g, 'social351.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', revenue: 5800 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮',
      status: '营业中', revenue: 3200 }
  ];
  GAME.state.money.cash = 500000;`);
  return g;
}
const view = g => J(g, 'social351View()');
const at = (g, placeId) => view(g).places.find(p => p.id === placeId).people;
const present = g => view(g).places.flatMap(p =>
  p.people.map(x => ({ ...x, placeId: p.id })));
const bankC = g => ev(g, '_fdrBankC()');
const cash = g => ev(g, 'GAME.state.money.cash');
const has351 = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.social351)');
const has350 = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.social350)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  social351: (GAME.state.cross && GAME.state.cross.social351) || null,
  social350: (GAME.state.cross && GAME.state.cross.social350) || null,
  stores: GAME.state.stores.list })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const doAct = (g, place, id, act) => J(g, `social351Do('${place}', '${id}', '${act}')`);
function setWx(g, name) {
  if (name == null) ev(g, 'cityWeather = undefined;');
  else ev(g, `cityWeather = function () { return { name: '${name}', temp: 20 }; };`);
}
/* 在接下来若干天里找到某天在场、且合条件的人（轮换总会轮到） */
function findPresent(g, pred, maxDays = 30) {
  for (let i = 0; i < maxDays; i++) {
    const hit = present(g).find(pred);
    if (hit) return hit;
    adv(g, 1);
  }
  return null;
}

test('只看不落键：看场所、看卡都不落键不动账，开局零变化', () => {
  const g = fresh();
  const before = snap(g);
  const bank0 = bankC(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.places.map(p => p.name)).toEqual(['街角咖啡馆', '社区公园']);
  // 天气没接进来：明说看不清，不编晴雨，两处各 3 人
  expect(v.weather.known).toBe(false);
  expect(v.text).toContain('天气看不清');
  expect(at(g, 'cafe').length).toBe(3);
  expect(at(g, 'park').length).toBe(3);
  const html = ev(g, 'social351CardHTML()');
  expect(html).toContain('去城里走走');
  expect(html).toContain('天气看不清');
  expect(ev(g, `social351CardHTML('park')`)).toContain('社区公园');
  expect(has351(g)).toBe(false);
  expect(has350(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
});

test('在场轮换：同日稳定、两处不重人、隔日换人，都是认得的街坊', () => {
  const g = fresh();
  setWx(g, '晴');
  const ids1 = present(g).map(p => p.personId);
  expect(present(g).map(p => p.personId)).toEqual(ids1); // 同日同人
  expect(new Set(ids1).size).toBe(ids1.length);          // 两处不重人
  const known = new Set(J(g, 'social350People()').people.map(p => p.personId));
  for (const id of ids1) expect(known.has(id)).toBe(true); // 不编人
  const sigs = new Set([ids1.join(',')]);
  for (let i = 0; i < 6; i++) { adv(g, 1); sigs.add(present(g).map(p => p.personId).join(',')); }
  expect(sigs.size).toBeGreaterThan(1); // 按日轮换
  expect(has351(g)).toBe(false);
});

test('天气影响在场人数：雨雪雾公园人少咖啡馆人多，晴天反过来', () => {
  const g = fresh();
  for (const name of ['大雨', '小雪', '浓雾', '雷阵雨']) {
    setWx(g, name);
    const v = view(g);
    expect(v.weather).toMatchObject({ known: true, bad: true, name });
    expect(at(g, 'park').length).toBe(2);
    expect(at(g, 'cafe').length).toBe(4);
    expect(v.text).toContain('公园里人少');
    expect(v.text).toContain('咖啡馆倒热闹');
    expect(v.places.find(p => p.id === 'park').note).toContain('人少');
  }
  setWx(g, '晴');
  expect(at(g, 'park').length).toBe(4);
  expect(at(g, 'cafe').length).toBe(3);
  expect(view(g).text).toContain('散步的人多');
  setWx(g, '多云');
  expect(at(g, 'park').length).toBe(4);
  // 天气读不到（函数不在/抛错）都明说看不清，不编
  setWx(g, null);
  expect(view(g).weather.known).toBe(false);
  ev(g, `cityWeather = function () { throw new Error('x'); };`);
  expect(view(g).weather.known).toBe(false);
  expect(view(g).text).toContain('看不清');
  expect(has351(g)).toBe(false);
});

test('名册暂缺明说不编人：场所照摆、活动拒绝、零副作用', () => {
  const g = fresh(false);
  const v = view(g);
  expect(v.known).toBe(false);
  expect(v.text).toContain('还没认全');
  expect(v.places.every(p => p.people.length === 0)).toBe(true);
  expect(ev(g, 'social351CardHTML()')).toContain('还没认全');
  const r = doAct(g, 'park', 'soc12345678', 'walk');
  expect(r.ok).toBe(false);
  expect(has351(g)).toBe(false);
  expect(has350(g)).toBe(false);
});

test('公园散步免费落键：关系涨、记忆进 v3.50 账、两边账都不动钱', () => {
  const g = fresh();
  setWx(g, '晴');
  const p0 = at(g, 'park')[0];
  const bank0 = bankC(g);
  const r = doAct(g, 'park', p0.personId, 'walk');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(0);
  expect(r.deltas.familiar).toBeGreaterThan(0);
  expect(has351(g)).toBe(true);
  expect(has350(g)).toBe(true);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  // 351 前缀日子键写进 v3.50 关系账（翻账前先看，见文件头注）
  expect(ev(g, `GAME.state.cross.social350.rel['${p0.personId}'].last['351walk']`))
    .toBe(ev(g, 'GAME.state.time.day'));
  // 共同经历能在认识的人那本账里翻到
  const p1 = J(g, 'social350People()').people.find(p => p.personId === p0.personId);
  expect(p1.met).toBe(true);
  expect(p1.rel.familiar).toBe(p0.rel.familiar + r.deltas.familiar);
  expect(p1.mem.length).toBe(1);
  expect(p1.mem[0].text).toContain(p0.name);
  expect(p1.mem[0].dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  // v3.50 清洗收走 351 键后，看一次场所就从本账补回，
  // 且本账仍拦得住同日再散步
  view(g);
  expect(ev(g, `GAME.state.cross.social350.rel['${p0.personId}'].last['351walk']`))
    .toBe(ev(g, 'GAME.state.time.day'));
  const again = doAct(g, 'park', p0.personId, 'walk');
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('today');
  expect(J(g, 'GAME.state.cross.social351').stats.walks).toBe(1);
});

test('咖啡馆小聚¥58、送小礼物¥88：只扣个人账户，公司现金一分不动', () => {
  const g = fresh();
  setWx(g, '大雨'); // 咖啡馆人多
  const [a, b] = at(g, 'cafe');
  const bank0 = bankC(g);
  const r1 = doAct(g, 'cafe', a.personId, 'gather');
  expect(r1.ok).toBe(true);
  expect(r1.msg).toContain('个人账户¥58');
  expect(bankC(g)).toBe(bank0 - 5800);
  expect(cash(g)).toBe(500000);
  const r2 = doAct(g, 'cafe', b.personId, 'gift');
  expect(r2.ok).toBe(true);
  expect(r2.msg).toContain('个人账户¥88');
  expect(r2.giftName).toBe(b.giftName); // 按兴趣挑的礼
  expect(r2.msg).toContain(b.giftName);
  expect(bankC(g)).toBe(bank0 - 5800 - 8800);
  expect(cash(g)).toBe(500000);
  const st = J(g, 'GAME.state.cross.social351');
  expect(st.stats).toMatchObject({ gathers: 1, gifts: 1, costTotal: 146 });
  const p1 = J(g, 'social350People()').people.find(p => p.personId === b.personId);
  expect(p1.mem[0].text).toContain(b.giftName);
});

test('送礼因人而异：节俭者克制且有点别扭，大方者好感涨得多', () => {
  const g = fresh();
  setWx(g, '晴');
  // 找到节俭与大方的人同一天都在场（轮换总会轮到）
  let pair = null;
  for (let i = 0; i < 40 && !pair; i++) {
    const list = present(g);
    const frugal = list.find(p => p.persona.spend === '节俭');
    const generous = list.find(p => p.persona.spend === '大方');
    if (frugal && generous) pair = { frugal, generous };
    else adv(g, 1);
  }
  expect(pair).toBeTruthy();
  // 先处到面熟以上，排除「还不熟送礼太重」的干扰
  const rel = {};
  for (const p of [pair.frugal, pair.generous]) {
    rel[p.personId] = { familiar: 50, trust: 40, intimate: 30, liking: 50,
      conflict: 0, metDay: 200, last: {}, mem: [] };
  }
  put(g, '__saved350', { v: 1, seq: 4, engagedDay: 200, lastTipDay: 0,
    rel, tips: [], stats: { chats: 4, coffees: 0, meals: 0, costTotal: 0 } });
  ev(g, 'social350Restore(__saved350);');
  const now = present(g);
  const f = now.find(p => p.personId === pair.frugal.personId);
  const gen = now.find(p => p.personId === pair.generous.personId);
  const rF = doAct(g, f.placeId, f.personId, 'gift');
  const rG = doAct(g, gen.placeId, gen.personId, 'gift');
  expect(rF.ok && rG.ok).toBe(true);
  expect(rF.deltas.liking).toBeLessThan(rG.deltas.liking);
  expect(rF.deltas.conflict).toBeGreaterThan(0); // 贵重适得其反，轻微
  expect(rF.deltas.conflict).toBeLessThanOrEqual(8);
  expect(rF.msg).toContain('太破费');
  expect(rG.msg).not.toContain('太破费');
});

test('把话说开：有芥蒂才说得开，芥蒂大降；没芥蒂拒绝零副作用', () => {
  const g = fresh();
  setWx(g, '晴');
  const p0 = present(g)[0];
  // 没芥蒂硬要说开：拒绝，不落键
  const no = doAct(g, p0.placeId, p0.personId, 'talk');
  expect(no.ok).toBe(false);
  expect(no.reason).toBe('noConflict');
  expect(no.msg).toContain('没什么芥蒂');
  expect(has351(g)).toBe(false);
  expect(has350(g)).toBe(false);
  // 芥蒂拉到 60 再说开
  put(g, '__saved350', { v: 1, seq: 9, engagedDay: 200, lastTipDay: 0,
    rel: { [p0.personId]: { familiar: 55, trust: 30, intimate: 25, liking: 40,
      conflict: 60, metDay: 200, last: {}, mem: [] } },
    tips: [], stats: { chats: 9, coffees: 0, meals: 0, costTotal: 0 } });
  ev(g, 'social350Restore(__saved350);');
  const now = present(g).find(p => p.personId === p0.personId);
  expect(now.canTalk).toBe(true);
  expect(now.stageName).toBe('有些芥蒂');
  const bank0 = bankC(g);
  const r = doAct(g, now.placeId, now.personId, 'talk');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(0);
  expect(r.deltas.conflict).toBeLessThanOrEqual(-6);
  expect(Math.abs(r.deltas.conflict)).toBeLessThanOrEqual(8);
  expect(r.deltas.trust).toBeGreaterThan(0);
  expect(r.person.rel.conflict).toBe(60 + r.deltas.conflict);
  expect(bankC(g)).toBe(bank0);
  expect(cash(g)).toBe(500000);
  const p1 = J(g, 'social350People()').people.find(p => p.personId === p0.personId);
  expect(p1.mem[0].text).toContain('把心里的话说开了');
});

test('拒绝零副作用：假人假场所假活动、人不在场、余额不足都不落键不扣钱', () => {
  const g = fresh();
  setWx(g, '晴');
  const parkP = at(g, 'park')[0];
  const cafeP = at(g, 'cafe')[0];
  const bank0 = bankC(g);
  expect(doAct(g, 'gym', parkP.personId, 'walk').reason).toBe('place');
  expect(doAct(g, '__proto__', parkP.personId, 'walk').ok).toBe(false);
  expect(doAct(g, 'park', parkP.personId, 'dance').reason).toBe('act');
  expect(doAct(g, 'cafe', cafeP.personId, 'walk').reason).toBe('placeAct');
  expect(doAct(g, 'park', cafeP.personId, 'gather').reason).toBe('placeAct');
  expect(doAct(g, 'park', 'socdeadbeef', 'walk').reason).toBe('person');
  expect(doAct(g, 'park', '__proto__', 'walk').ok).toBe(false);
  // 人今天在咖啡馆，去公园找他散步：不在场
  const absent = doAct(g, 'park', cafeP.personId, 'walk');
  expect(absent.ok).toBe(false);
  expect(absent.reason).toBe('absent');
  expect(absent.msg).toContain(cafeP.name);
  expect(has351(g)).toBe(false);
  expect(has350(g)).toBe(false);
  expect(bankC(g)).toBe(bank0);
  // 个人账户只剩 ¥10：小聚与送礼都被拒
  ev(g, 'capState().accounts.founder.bankC = 1000;');
  const poor = doAct(g, 'cafe', cafeP.personId, 'gather');
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('balance');
  expect(poor.msg).toContain('不能动公司的钱');
  expect(doAct(g, 'cafe', cafeP.personId, 'gift').ok).toBe(false);
  expect(has351(g)).toBe(false);
  expect(has350(g)).toBe(false);
  expect(bankC(g)).toBe(1000);
  expect(cash(g)).toBe(500000);
  // 已有账时拒绝也不改账
  expect(doAct(g, 'park', parkP.personId, 'walk').ok).toBe(true);
  const before = snap(g);
  expect(doAct(g, 'park', 'socdeadbeef', 'walk').ok).toBe(false);
  expect(doAct(g, 'cafe', cafeP.personId, 'gift').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(1000);
});

test('每日防刷：每人每样一天一次，换一样与隔天照常', () => {
  const g = fresh();
  setWx(g, '晴');
  const p = at(g, 'park')[0];
  expect(doAct(g, 'park', p.personId, 'walk').ok).toBe(true);
  expect(doAct(g, 'park', p.personId, 'walk').reason).toBe('today');
  // 同一天换一样可以（送礼），换一个人散步也可以
  expect(doAct(g, 'park', p.personId, 'gift').ok).toBe(true);
  const q = at(g, 'park')[1];
  expect(doAct(g, 'park', q.personId, 'walk').ok).toBe(true);
  // 礼物同日再送被拦，不重复扣钱
  const bank1 = bankC(g);
  expect(doAct(g, 'park', p.personId, 'gift').ok).toBe(false);
  expect(bankC(g)).toBe(bank1);
  // 等他哪天又在公园，散步照常
  let done = false;
  for (let i = 0; i < 20 && !done; i++) {
    adv(g, 1);
    if (at(g, 'park').some(x => x.personId === p.personId)) {
      expect(doAct(g, 'park', p.personId, 'walk').ok).toBe(true);
      done = true;
    }
  }
  expect(done).toBe(true);
});

test('五维封顶与单次封顶：贴顶活动不越界，芥蒂不跌破零', () => {
  const g = fresh();
  setWx(g, '晴');
  const p = present(g)[0];
  put(g, '__saved350', { v: 1, seq: 9, engagedDay: 200, lastTipDay: 0,
    rel: { [p.personId]: { familiar: 99, trust: 98, intimate: 97, liking: 99,
      conflict: 50, metDay: 200, last: {}, mem: [] } },
    tips: [], stats: { chats: 9, coffees: 0, meals: 0, costTotal: 0 } });
  ev(g, 'social350Restore(__saved350);');
  const now = present(g).find(x => x.personId === p.personId);
  const r = doAct(g, now.placeId, now.personId, 'talk');
  expect(r.ok).toBe(true);
  for (const k of ['familiar', 'trust', 'intimate', 'liking', 'conflict']) {
    expect(Math.abs(r.deltas[k])).toBeLessThanOrEqual(8);
    expect(r.person.rel[k]).toBeGreaterThanOrEqual(0);
    expect(r.person.rel[k]).toBeLessThanOrEqual(100);
  }
  expect(r.person.rel.familiar).toBe(100);
});

test('Restore 清洗防串档：原型键与坏数据收回界内，旧档清残留', () => {
  const g = fresh();
  setWx(g, '晴');
  const p = at(g, 'park')[0];
  expect(doAct(g, 'park', p.personId, 'walk').ok).toBe(true);
  // 旧档 undefined：残留删干净，今天又能散步（关系账在 350 那边不受影响）
  ev(g, 'social351Restore(undefined);');
  expect(has351(g)).toBe(false);
  expect(at(g, 'park').find(x => x.personId === p.personId).doneToday.walk).toBe(false);
  // 坏档：原型键、假人、假活动、未来日子、多余格子
  ev(g, `social351Restore(JSON.parse(JSON.stringify({
    v: 99, seq: 1e12, engagedDay: 99999, junk: 'x',
    done: {
      '__proto__': { walk: 1 },
      'soczzzzzzzz': { walk: 1 },
      '${p.personId}': { walk: 99999, dance: 1, gift: 'x' }
    },
    stats: { walks: -3, gathers: 1e9, gifts: 2, talks: 0, costTotal: -1 }
  })));`);
  const st = J(g, 'GAME.state.cross.social351');
  expect(Object.keys(st)).not.toContain('junk');
  expect(Object.keys(st.done)).toEqual([p.personId]);
  expect(st.done[p.personId]).not.toHaveProperty('dance');
  expect(st.done[p.personId].walk).toBeLessThanOrEqual(ev(g, 'GAME.state.time.day'));
  expect(st.stats.walks).toBe(0);
  expect({}.polluted).toBeUndefined();
  // 换一份存档是覆盖不是合并
  put(g, '__other', { v: 1, seq: 0, engagedDay: 214, done: {},
    stats: { walks: 0, gathers: 0, gifts: 0, talks: 0, costTotal: 0 } });
  ev(g, 'social351Restore(__other);');
  expect(J(g, 'GAME.state.cross.social351').done).toEqual({});
});

test('卡片文案说人话：场所切换、按钮够大、状态带字带形、无架构术语', () => {
  const g = fresh();
  setWx(g, '<script>雨');
  const cafeP = at(g, 'cafe')[0];
  const html = ev(g, `social351CardHTML('cafe', '${cafeP.personId}')`);
  expect(html).toContain('去城里走走');
  expect(html).toContain('街角咖啡馆');
  expect(html).toContain('社区公园');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('aria-pressed="false"');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('咖啡馆小聚 ¥58');
  expect(html).toContain('送小礼物 ¥88');
  expect(html).toContain('没什么芥蒂，不用把话说开');
  expect(html).toContain(cafeP.stageMark + ' ' + cafeP.stageName);
  expect(html).toContain(cafeP.giftName);
  expect(html).toContain('个人账户');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('&lt;script&gt;'); // 天气名转义
  expect(html).not.toContain('<script>雨');
  const parkP = at(g, 'park')[0];
  const parkHtml = ev(g, `social351CardHTML('park', '${parkP.personId}')`);
  expect(parkHtml).toContain('公园散步（不花钱）');
  for (const w of ['引擎', '模型', '状态机', '好感度', '公式', '工作台',
    '功能清单', '模块', '系数', '五维']) {
    expect(html, w).not.toContain(w);
    expect(parkHtml, w).not.toContain(w);
  }
});

test('场所切换、点人展开与活动按钮：Bind 绑得上，Mount 摆得上且不动账', () => {
  const g = fresh();
  setWx(g, '晴');
  const p = at(g, 'park')[0];
  ev(g, `var __handlers = {};
    function __btn(key, val) {
      return { getAttribute: function () { return val; },
        addEventListener: function (evName, fn) { __handlers[key] = fn; } };
    }
    var __root = { querySelectorAll: function (sel) {
      if (sel === '[data-soc351-place]') return [__btn('place', 'park')];
      if (sel === '[data-soc351-person]') return [__btn('person', '${p.personId}')];
      if (sel === '[data-soc351-act]') return [__btn('act', 'park|${p.personId}|walk')];
      return [];
    } };
    var __redraws = 0;
    social351Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers.place();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(ev(g, 'social351CardHTML()')).toContain('aria-pressed="true"');
  ev(g, '__handlers.person();');
  expect(ev(g, '__redraws')).toBe(2);
  expect(ev(g, 'social351CardHTML()')).toContain('公园散步（不花钱）');
  ev(g, '__handlers.act();');
  expect(ev(g, '__redraws')).toBe(3);
  expect(has351(g)).toBe(true);
  expect(ev(g, 'social351CardHTML()')).toContain('一起经历过的事');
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
    var __mounted = social351Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('去城里走走');
  expect(ev(g2, '__box.innerHTML')).toContain('去城里走走');
  expect(snap(g2)).toEqual(before);
});
