/* twin v3.72 · 街坊的口味变没变（res372.js）：居民与营销
 * 合一张卡。读认识的人与店门口街坊册现账摆眼下爱吃什么、
 * 对价格怎么看，读活动券会员三本账摆最近招呼到哪一步，
 * 读不到明说暂缺不编；亲手请一位街坊试新品小份，小额真
 * 扣公司现金一处出口留单号、一天一位同一位隔十四天、合
 * 不合口味确定性、记忆写回关系账守卫透传；回看试菜那天
 * 对眼下，口味变没变照实对照。不给来客与营收加成；拒绝
 * 零副作用；只看不落键、读档清洗防假记录挤占。 */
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

function fresh(withPeople = true, withBooks = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withPeople) {
    load(g, 'pop-near-ops.js');
    load(g, 'social350.js');
  }
  if (withBooks) {
    load(g, 'marketing-ledger-ops.js');
    load(g, 'coupon-ops.js');
    load(g, 'member-deep-ops.js');
  }
  load(g, 'res372.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', revenue: 5800 }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];`);
  return g;
}
const view = g => J(g, 'res372View()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.res372)');
const taste = (g, id) => J(g, `res372Taste(${JSON.stringify(id)})`);
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  revenue: GAME.state.stores.list[0].revenue,
  journal: GAME.state.money.journal,
  res372: (GAME.state.cross && GAME.state.cross.res372) || null,
  social350: (GAME.state.cross && GAME.state.cross.social350) || null,
  founderLife: GAME.state.founderLife || null })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('只看不落键：眼下口味与活动券会员一屏摆现账，看卡不动账', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.storeName).toBe('行无疆·广州1店');
  expect(v.knownCount).toBeGreaterThanOrEqual(6);
  expect(v.people.length).toBe(6);
  expect(v.tasteCostYuan).toBe(80);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(new Set(v.people.map(p => p.personId)).size).toBe(6);
  for (const p of v.people) {
    expect(p.diet).toBeTruthy();
    expect(p.tasteTxt).toContain('爱吃' + p.diet);
    expect(p.changeTxt).toContain('还没请这位试过新品');
    expect(p.changeTxt).toContain('暂缺，不猜');
    expect(p.ready).toBe(true);
    expect(p.readyTxt).toBe('今天就可以请');
  }
  const dietTotal = v.tasteSummary.dietRows.reduce((n, r) => n + r.count, 0);
  expect(dietTotal + v.tasteSummary.dietMissing).toBe(v.knownCount);
  expect(v.tasteSummary.text).toContain('爱吃什么聊清了');
  // 活动券会员三本账都在桌上，没办过就照实摆零、会员家底暂缺
  expect(v.books.map(b => b.label)).toEqual(['营销活动', '优惠券', '会员']);
  expect(v.books.every(b => b.present)).toBe(true);
  expect(v.books[0].text).toContain('还没有办过');
  expect(v.books[2].text).toContain('会员家底暂缺');
  expect(v.booksText).toContain('不能替街坊说口味变了');
  expect(v.missing).toEqual([]);
  expect(v.review.recent).toEqual({ times: 0, people: 0, costYuan: 0, liked: 0 });
  const html = ev(g, 'res372CardHTML()');
  expect(html).toContain('♨ 街坊眼下爱吃什么');
  expect(html).toContain('◆ 最近活动、券、会员招呼到哪一步');
  expect(html).toContain('☰ 回看试菜，口味变没变');
  expect(html).toContain('data-res372-taste=');
  expect(html).toContain('试新品 ¥80');
  // 零重叠加固：够大的按钮、长话断得开、不撑出卡外
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('max-width:100%');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).toContain('backdrop-filter:blur(10px)');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('账读不到明说暂缺：无街坊账无活动账时看与请都零副作用', () => {
  const g = fresh(false, false);
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(false);
  expect(v.people).toEqual([]);
  expect(v.text).toContain('还没认全');
  expect(v.tasteSummary.text).toContain('暂缺，不猜');
  expect(v.books.every(b => !b.present)).toBe(true);
  expect(v.missing.join('')).toContain('营销活动');
  expect(v.missing.join('')).toContain('优惠券');
  expect(v.missing.join('')).toContain('会员');
  const r = taste(g, 'soc1234abcd');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('unknown');
  expect(r.msg).toContain('还没认全');
  const html = ev(g, 'res372CardHTML()');
  expect(html).not.toContain('data-res372-taste=');
  expect(html).toContain('的账暂缺');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('某一项读不到明说暂缺不编数：现账缺字段逐项暂缺', () => {
  const g = fresh();
  ev(g, `social350People = function () { return { known: true, storeId: 1,
    storeName: '行无疆·广州1店', people: [{ personId: 'soc00000001',
      name: '阿珍', kindId: 'office', kindName: '上班族',
      ageBand: '', diet: '', relation: '',
      persona: { social: '慢热', temper: '理性', spend: '适中', mood: '' },
      rel: { familiar: 30, trust: 20, intimate: 10, liking: 30, conflict: 0 },
      stageName: '面熟', stageMark: '◐' }] }; };
    popNearRosterOf = function () { return null; };
    mktLedgerView = function () { return null; };
    couponView = function () { return null; };
    memberDeep336View = function () { return null; };`);
  const v = view(g);
  expect(v.known).toBe(true);
  const p = v.people[0];
  expect(p.diet).toBeNull();
  expect(p.tasteTxt).toContain('爱吃什么暂缺');
  expect(p.tasteTxt).toContain('不猜');
  expect(p.hauntTxt).toContain('暂缺');
  expect(p.incomeTxt).toContain('收入档暂缺');
  expect(p.incomeTxt).toContain('不编数');
  expect(v.tasteSummary.dietMissing).toBe(1);
  expect(v.books.every(b => !b.present)).toBe(true);
  expect(v.missing.length).toBe(3);
  expect(hasKey(g)).toBe(false);
});

test('请街坊试新品：真扣公司现金一处留单号、记忆写回、个人账不动', () => {
  const g = fresh();
  const p = view(g).people[0];
  const founderBefore = snap(g).founderLife;
  const r = taste(g, p.personId);
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(80);
  expect(r.docNo).toMatch(/^SP-\d{8}-001$/);
  expect(['liked', 'plain', 'notfit']).toContain(r.verdict);
  expect(r.dietThen).toBe(p.diet);
  expect(r.msg).toContain('花了公司现金¥80');
  expect(r.msg).toContain('单号 ' + r.docNo);
  expect(r.msg).toContain('没动你个人账户');
  expect(r.msg).toContain('不保证这位多来');
  expect(r.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(cash(g)).toBe(500000 - 80);
  expect(snap(g).founderLife).toEqual(founderBefore);
  expect(snap(g).revenue).toBe(5800); // 不给营收添好处
  const journal = J(g, 'GAME.state.money.journal');
  const hits = journal.filter(e => e.memo && e.memo.includes('试新品'));
  expect(hits).toHaveLength(1); // 只经一处出口，只留一笔凭证
  expect(hits[0].amountC).toBe(-8000);
  expect(hits[0].memo).toContain(r.docNo);
  expect(hits[0].bizRef.type).toBe('res372');
  const after = J(g, 'social350People()').people
    .find(x => x.personId === p.personId);
  expect(after.mem[0].text).toContain('请' + p.name + '到行无疆·广州1店试了新品小份');
  for (const k of ['familiar', 'trust', 'intimate', 'liking', 'conflict']) {
    expect(Math.abs(r.deltas[k])).toBeLessThanOrEqual(8);
  }
  expect(r.deltas.familiar).toBeGreaterThan(0);
  const v = view(g);
  expect(v.history[0].docNo).toBe(r.docNo);
  expect(v.history[0].dietThen).toBe(p.diet);
  expect(v.history[0].changeTxt).toContain('口味没变');
  expect(v.review.recent.times).toBe(1);
  expect(v.review.recent.costYuan).toBe(80);
  expect(v.review.text).toContain('近一个月请过1位街坊试新品');
  const shown = v.people.find(x => x.personId === p.personId);
  expect(shown.ready).toBe(false);
  expect(shown.changeTxt).toContain('口味没变');
});

test('合不合口味确定性：同一位同一副口味，两局回应一模一样', () => {
  const a = fresh(); const b = fresh();
  const pa = view(a).people[1];
  const pb = view(b).people[1];
  expect(pb.personId).toBe(pa.personId);
  const ra = taste(a, pa.personId);
  const rb = taste(b, pb.personId);
  expect(ra.ok && rb.ok).toBe(true);
  expect(rb.verdict).toBe(ra.verdict);
  expect(rb.msg).toBe(ra.msg);
  expect(rb.deltas).toEqual(ra.deltas);
  expect(rb.docNo).toBe(ra.docNo);
});

test('规矩：一天一位、同一位隔十四天、假人拒绝，统统零副作用', () => {
  const g = fresh();
  const [p1, p2] = view(g).people;
  expect(taste(g, p1.personId).ok).toBe(true);
  let before = snap(g);
  let r = taste(g, p2.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('sameDay');
  expect(snap(g)).toEqual(before);
  adv(g, 1);
  before = snap(g);
  r = taste(g, p1.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cooldown');
  expect(r.msg).toContain('之后再请这位');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(before);
  expect(taste(g, p2.personId).ok).toBe(true);
  expect(cash(g)).toBe(500000 - 160);
  adv(g, 13);
  expect(taste(g, p1.personId).ok).toBe(true);
  expect(cash(g)).toBe(500000 - 240);
  adv(g, 1);
  before = snap(g);
  for (const bad of ['__proto__', 'constructor', 'socffffffff', '', null, 42]) {
    r = taste(g, bad);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('person');
  }
  expect(J(g, "res372Act('dance', 1)").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect({}.polluted).toBeUndefined();
});

test('现金不够或账没对上婉拒：钱不动、不落键、不记来往', () => {
  const g = fresh();
  const p = view(g).people[0];
  ev(g, 'GAME.state.money.cash = 79;');
  let before = snap(g);
  let r = taste(g, p.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('balance');
  expect(r.msg).toContain('还差¥1');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  ev(g, 'GAME.state.money.cash = 500000; GAME.mut.money.spend = undefined;');
  before = snap(g);
  r = taste(g, p.personId);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(r.msg).toContain('钱一分没动');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('回看对照：口味变了照实摆两样，过了月进对照那一格', () => {
  const g = fresh();
  const p = view(g).people[0];
  const r = taste(g, p.personId);
  expect(r.ok).toBe(true);
  // 眼下这位改爱吃别的了：对照要摆出上回与眼下两样
  ev(g, `var __orig = social350People;
    social350People = function () { var v = __orig();
      v.people.forEach(function (x) {
        if (x.personId === ${JSON.stringify(p.personId)}) {
          x.diet = x.diet === '火锅' ? '粤菜' : '火锅';
        }
      });
      return v; };`);
  let v = view(g);
  expect(v.history[0].changeTxt).toContain('口味变了');
  expect(v.history[0].changeTxt).toContain('试菜那天爱吃' + r.dietThen);
  expect(v.history[0].dietNow).not.toBe(r.dietThen);
  const shown = v.people.find(x => x.personId === p.personId);
  expect(shown.changeTxt).toContain('口味变了');
  expect(ev(g, 'res372CardHTML()')).toContain('口味变了');
  adv(g, 31);
  v = view(g);
  expect(v.review.recent.times).toBe(0);
  expect(v.review.earlier.times).toBe(1);
  expect(v.review.earlier.costYuan).toBe(80);
  expect(v.review.text).toContain('近一个月还没请街坊试新品');
  expect(v.review.text).toContain('再往前一个月请过1位');
  expect(v.history.length).toBe(1); // 旧记录还在，只是落出近一个月
});

test('Restore 清洗：假记录挤不掉真记录，假日子堵不了真试菜，旧档清残留', () => {
  const g = fresh();
  const [p1, p2] = view(g).people;
  const r = taste(g, p1.personId);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.res372');
  const today = ev(g, 'GAME.state.time.day');
  const ymd = r.docNo.slice(3, 11);
  const dirty = JSON.parse(JSON.stringify(saved));
  const fakes = [];
  for (let i = 0; i < 80; i++) {
    // 样子全对、只是流水里对不上的假记录，想把真记录挤出去
    fakes.push({ kind: 'taste', personId: 'soc1234abcd', name: '假人',
      storeName: '店', dietThen: '粤菜', verdict: 'liked', text: '试了',
      costYuan: 80, day: today, docNo: 'SP-' + ymd + '-' + (900 + i) });
    fakes.push({ kind: 'taste', personId: p2.personId, name: p2.name,
      storeName: '店', dietThen: '粤菜', verdict: 'liked', text: '试了',
      costYuan: 9999, day: today, docNo: 'SP-' + ymd + '-' + (800 + i) }); // 花费不对
    fakes.push({ kind: 'taste', personId: p2.personId, name: p2.name,
      storeName: '店', dietThen: '粤菜', verdict: 'hot', text: '试了',
      costYuan: 80, day: today, docNo: 'SP-' + ymd + '-' + (700 + i) }); // 回应不对
    fakes.push({ kind: 'taste', personId: p2.personId, name: p2.name,
      storeName: '店', dietThen: '粤菜', verdict: 'liked', text: '试了',
      costYuan: 80, day: today, docNo: 'SP-20260101-' + (600 + i) }); // 单号日子对不上
    fakes.push({ kind: 'taste', personId: '__proto__', name: '坏人',
      storeName: '店', dietThen: '粤菜', verdict: 'liked', text: '试了',
      costYuan: 80, day: today + 30, docNo: 'SP-' + ymd + '-' + (500 + i) });
  }
  dirty.entries = fakes.concat(dirty.entries, dirty.entries);
  dirty.lastTaste = { [p2.personId]: today };
  dirty.lastTasteDay = today;
  dirty.stats = { tastes: 999, costTotal: 999999, liked: 999, plain: 0, notfit: 0 };
  dirty.extra = { hack: 1 };
  ev(g, `res372Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.res372');
  expect(st.entries).toHaveLength(1); // 真记录留下了，假的全清走
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].verified).toBe(true);
  expect(st.seq).toBe(1);
  expect(st.stats.tastes).toBe(1);
  expect(st.stats.costTotal).toBe(80);
  expect(st.lastTaste[p2.personId]).toBeUndefined(); // 假日子不算数
  expect(st.extra).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 同日真记录还在，今天请不了第二位；明天 p2 没被假日子堵住
  expect(taste(g, p2.personId).reason).toBe('sameDay');
  adv(g, 1);
  expect(taste(g, p2.personId).ok).toBe(true);
  // 旧档传 undefined 清残留，无参只看不改
  ev(g, 'res372Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).history).toEqual([]);
  const before = snap(g);
  ev(g, 'res372Restore();');
  expect(snap(g)).toEqual(before);
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形', () => {
  const g = fresh();
  const p = view(g).people[0];
  const msgs = [ev(g, 'res372CardHTML()')];
  msgs.push(taste(g, p.personId).msg);
  msgs.push(taste(g, p.personId).msg);
  msgs.push(taste(g, 'moon').msg);
  msgs.push(ev(g, 'res372CardHTML()'));
  adv(g, 8);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却', '架构', '口径', '市值', '加成'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const html = ev(g, 'res372CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('☕ 请');
  expect(html).toContain('☰ 回看试菜，口味变没变');
});

test('按钮绑定防双办、挂载摆得上且只看不动账、名字转义不串版', () => {
  const g = fresh();
  ev(g, `social350People = function () { return { known: true, storeId: 1,
    storeName: '<b>店</b>', people: [{ personId: 'soc00000002',
      name: '<script>x</script>', kindId: 'office', kindName: '上班族',
      ageBand: '26–35岁', diet: '粤菜', relation: '常客',
      persona: { social: '外向', temper: '感性', spend: '适中', mood: '' },
      rel: { familiar: 60, trust: 50, intimate: 30, liking: 60, conflict: 0 },
      stageName: '朋友', stageMark: '●' }] }; };
    popNearRosterOf = function () { return null; };`);
  const html = ev(g, 'res372CardHTML()');
  expect(html).not.toContain('<script>x</script>');
  expect(html).toContain('&lt;script&gt;');
  const clicked = ev(g, `var btn = { attrs: { 'data-res372-taste': 'soc00000002' },
      handlers: [],
      getAttribute: function (k) { return this.attrs[k]; },
      addEventListener: function (t, f) { this.handlers.push(f); } };
    var root = { innerHTML: '', querySelectorAll: function () { return [btn]; } };
    res372Bind(root, function () {});
    res372Bind(root, function () {});
    btn.handlers.forEach(function (f) { f(); });
    btn.handlers.length;`);
  expect(clicked).toBe(1);
  expect(cash(g)).toBe(500000 - 80);
  expect(J(g, "res372Act('taste', 'soc00000002')").ok).toBe(false);
  expect(cash(g)).toBe(500000 - 80); // 同日再点不重复扣
  expect(ev(g, 'res372Mount(null)')).toBe(false);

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
    var __mounted = res372Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].className')).toBe('miniCard glass');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('街坊的口味变没变');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('res372Box');
  expect(ev(g2, '__box.innerHTML')).toContain('res372-card');
  expect(hasKey(g2)).toBe(false);
  expect(snap(g2)).toEqual(before);
});

test('源码守界：不另造来客营收好处，钱只经公司总账一处出口', () => {
  const src = fs.readFileSync(path.join(SB, 'res372.js'), 'utf8');
  for (const bad of ['TrafficFactor', 'trafficFactor', 'revenueFactor',
    'GAME.state.money.cash -=', 'GAME.state.money.cash +=',
    '_fdrBankAddC', 'Math.random']) {
    expect(src).not.toContain(bad);
  }
  expect(src.match(/GAME\.mut\.money\.spend\(/g).length).toBe(1);
  expect(src).toContain("bizRef: { type: 'res372'");
});
