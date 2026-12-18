/* twin v4.39 · 七类投资者（investors439.js）阶段四一步：
 * 个人/价值机构/成长基金/对冲基金/指数基金/养老金/做市
 * 商逐类摆——这类人看什么、眼下账上真记了什么。现账八
 * 席位按类归：个人=居民投资者+个人大户，价值机构=保险
 * 资金+公募基金，对冲照私募基金席位、做市照量化席位摆
 * 并明说现账没单列，养老金照养老金席位；成长基金只有
 * 一只可认购产品、没单列席位，指数基金现账没记、整类
 * 暂缺，不编资金不编持仓不编收益。买卖方向与节奏照今
 * 日全场挂单/成交现算，不把股价变化归因给某一类。亲手
 * 二选一请券商做一回机构路演或整理一回投资者关系材料
 * （两步确认、公司现金 misc 一处出口留单号 IV/IW、隔三
 * 十天、拒绝零副作用）；一个月回看只对照不归因。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。同业名单与八席位挂单/成交
 * 读现账全场汇总；五类有席位账（个人/价值/对冲/养老金/
 * 做市），路演底钱 ¥1,800+每类跑动 ¥300×5=¥3,300，整理
 * 材料底钱 ¥1,200+每类 ¥200×5=¥2,200。 */
function fresh(withBook = true) {
  const g = createGame();
  if (withBook) {
    load(g, 'capital/capital.js');
    load(g, 'sector-index-ops.js');
    load(g, 'macro-ops.js');
    load(g, 'sector-invest-ops.js');
    load(g, 'orderbook-ops.js');
    load(g, 'fund-ops.js');
  }
  load(g, 'ledger.js');
  load(g, 'investors439.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.time.min = 10 * 60 + 30;
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [
    { day: 214, acct: 'misc', amountC: 0, memo: '期初余额接管',
      bizRef: { type: 'opening', id: null } } ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  ob334: (GAME.state.cross && GAME.state.cross.orderbook334) || null,
  fund: (GAME.state.cross && GAME.state.cross.fund335) || null,
  inv439: (GAME.state.cross && GAME.state.cross.investors439) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.investors439)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('七类逐类读现账：席位归类、方向节奏现算，暂缺明说，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'investors439View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.classes.map(c => c.key)).toEqual(
    ['personal', 'value', 'growth', 'hedge', 'index', 'pension', 'maker']);
  expect(v.classes.map(c => c.name)).toEqual(
    ['个人', '价值机构', '成长基金', '对冲基金', '指数基金', '养老金', '做市商']);
  const by = k => v.classes.find(c => c.key === k);
  expect(by('personal').seatNames).toEqual(['居民投资者', '个人大户']);
  expect(by('value').seatNames).toEqual(['公募基金', '保险资金']);
  expect(by('hedge').seatNames).toEqual(['私募基金']);
  expect(by('hedge').note).toContain('没单列对冲基金');
  expect(by('maker').seatNames).toEqual(['量化席位']);
  expect(by('maker').note).toContain('没单列做市商');
  expect(by('pension').seatNames).toEqual(['养老金']);
  expect(by('pension').fundYi).toBe(5900);
  /* 成长基金：没单列席位，只有可认购产品摆出来对照 */
  expect(by('growth').known).toBe(false);
  expect(by('growth').product.name).toContain('成长精选');
  expect(by('growth').missing.join('')).toContain('暂缺');
  /* 指数基金：现账整类没记，不编资金持仓收益 */
  expect(by('index').known).toBe(false);
  expect(by('index').fundYi).toBeNull();
  expect(by('index').netYuan).toBeNull();
  expect(by('index').missing.join('')).toContain('指数基金');
  expect(by('index').missing.join('')).toContain('暂缺');
  /* 每类都写清看什么；有席位的类今日方向照成交现算 */
  v.classes.forEach(c => expect(c.watch.length).toBeGreaterThan(4));
  ['personal', 'value', 'hedge', 'pension', 'maker'].forEach(k => {
    expect(by(k).known).toBe(true);
    expect(by(k).netYuan).toBe(by(k).buyYuan - by(k).sellYuan);
    expect(by(k).directionTxt).toMatch(/净买入|净卖出|买卖相抵|今天没出手|没成交/);
    expect(by(k).rhythmTxt.length).toBeGreaterThan(4);
  });
  /* 全场买卖两头对平（含不在七类里的外资席位单列） */
  expect(v.group.companyCount).toBe(J(g, 'sectorInvCompanies(214).length'));
  expect(v.group.tradeCount).toBeGreaterThan(0);
  expect(v.group.buyYuan).toBe(v.group.sellYuan);
  expect(v.group.classesKnown).toBe(5);
  expect(v.foreign.seatName).toBe('外资');
  expect(v.text).toContain('不把股价涨跌算到哪一类头上');
  expect(v.steps.roadshow).toMatchObject(
    { can: true, baseYuan: 1800, subYuan: 1500, totalYuan: 3300 });
  expect(v.steps.materials).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 1000, totalYuan: 2200 });
  const html = ev(g, 'investors439CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-i439-act');
  expect(html).toContain('指数基金');
  expect(html).toContain('暂缺');
  expect(html).toContain('请券商做一回机构路演');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('现账不在场：七类整卡暂缺明说，干预不花钱', () => {
  const g = fresh(false);
  const before = snap(g);
  const v = J(g, 'investors439View()');
  expect(v.known).toBe(false);
  expect(v.classes.length).toBe(7);
  v.classes.forEach(c => {
    expect(c.known).toBe(false);
    expect(c.missing.join('')).toContain('暂缺');
  });
  expect(v.missing.join('')).toContain('暂缺');
  expect(J(g, `investors439Help('roadshow')`).ok).toBe(false);
  expect(J(g, `investors439Help('materials', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、变价拒绝、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `investors439Help('roadshow', true)`).ok).toBe(false); /* 没先问 */
  const ask = J(g, `investors439Help('roadshow')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(3300);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  /* 问完现金变了样：拒绝重确认，不扣款 */
  ev(g, 'GAME.state.money.cash = 499999;');
  const drift = J(g, `investors439Help('roadshow', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(499999);
  ev(g, 'GAME.state.money.cash = 500000;');
  J(g, `investors439Help('roadshow')`);
  const r = J(g, `investors439Help('roadshow', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('IV-20261203-001');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3300);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-330000);
  expect(hit.bizRef).toEqual({ type: 'investors439', id: 'hq' });
  expect(hit.memo).toContain('请券商做一回机构路演');
  /* 干预钱不进成交、不改席位账 */
  expect(J(g, 'investors439View()').group.tradeCount)
    .toBe(before && J(g, 'investors439View()').group.tradeCount);
  expect(snap(g).ob334).toBeNull();
  expect(snap(g).fund).toBeNull();
  const again = J(g, `investors439Help('materials')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `investors439Help('roadshow', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3300);
  adv(g, 30);
  const v = J(g, 'investors439View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].classesBefore).toBe(5);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `investors439Act('materials')`);
  const r2 = J(g, `investors439Act('materials', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('IW-20270102-002');
  expect(r2.totalYuan).toBe(2200);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，已退回不复活，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `investors439Help('bogus')`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `investors439Help('roadshow')`);
  expect(J(g, `investors439Help('roadshow', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  J(g2, `investors439Help('roadshow')`);
  const r = J(g2, `investors439Help('roadshow', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.investors439');
  const fake = { ...saved.entries[0], docNo: 'IV-20261203-777', seqNo: 777 };
  ev(g2, `investors439Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g2, 'investors439View()');
  expect(v.history[0].docNo).toBe('IV-20261203-001');
  expect(v.history.some(e => e.docNo === 'IV-20261203-777')).toBe(false);
  /* entries 丢失、凭证还在：照凭证重建，冷却不失效 */
  ev(g2, `investors439Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'investors439View()').history[0].docNo).toBe('IV-20261203-001');
  expect(J(g2, `investors439Help('materials')`).msg).toContain('2027年1月2日');
  /* 已退回的不复活 */
  ev(g2, `GAME.state.money.journal.push({ day: 214, acct: 'misc',
    amountC: 330000, memo: '办事费退回（单号 IV-20261203-001）',
    bizRef: { type: 'investors439', id: 'hq' } });`);
  ev(g2, `investors439Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'investors439View()').history.length).toBe(0);
  ev(g2, 'investors439Restore(undefined)');
  expect(hasKey(g2)).toBe(false);
});
