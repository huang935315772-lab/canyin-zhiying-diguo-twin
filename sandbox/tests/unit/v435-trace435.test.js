/* twin v4.35 · 一笔钱从哪来到哪去（trace435.js）阶段一
 * 底层一步：总部卡读总账流水/事件/采购订单真记录，挑最
 * 近几笔逐笔摆日子、门店或部门、事由、金额、单号与关
 * 联单，点选一笔看上下游关联记录；现账没记的环节逐项
 * 明说暂缺不编。亲手办请会计逐笔对账或抽查一笔流水
 * （两步确认、公司现金 misc 一处出口留单号 QA/QB、隔
 * 三十天、拒绝零副作用）；一个月回看只对照不归因；干
 * 预钱挂本卡编号不进追溯合计重复算。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。近三十天流水 6 笔（不算
 * 本卡干预）：天河店营收进账 ¥120,000（带单号、有关联
 * 的食材出账与退款冲减）、食材采购出账 ¥64,000（采购
 * 订单对得上）、营收退款出账 ¥5,000、北京1店营收进账
 * ¥60,000（没写单号、没记事由外细节）、房租出账
 * ¥30,000（挂总部、部门暂缺）。进账合计 ¥180,000，出
 * 账合计 ¥99,000；有暂缺环节的笔数照现账数。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'trace435.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', status: '营业中' },
    { id: 2, name: '行无疆·北京1店', city: '北京', status: '营业中' }
  ];
  GAME.state.money.journal = [
    { seq: 101, day: 210, min: 600, acct: 'food', amountC: -6400000,
      balanceAfterC: 43600000, memo: '食材采购 行无疆·天河店（单号 CG-20261129-011）',
      bizRef: { type: 'store', id: 1 } },
    { seq: 102, day: 212, min: 700, acct: 'rev_store', amountC: 12000000,
      balanceAfterC: 55600000, memo: '门店营收 行无疆·天河店（单号 YS-20261201-021）',
      bizRef: { type: 'store', id: 1 } },
    { seq: 103, day: 213, min: 700, acct: 'refund', amountC: -500000,
      balanceAfterC: 55100000, memo: '营收退款 行无疆·天河店（单号 YS-20261201-021）',
      bizRef: { type: 'store', id: 1 } },
    { seq: 104, day: 213, min: 800, acct: 'rev_store', amountC: 6000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { seq: 105, day: 214, min: 500, acct: 'rent', amountC: -3000000,
      balanceAfterC: 50000000, memo: '房租', bizRef: { type: 'hq', id: 'hq' } },
    { seq: 90, day: 180, min: 500, acct: 'rev_store', amountC: 9000000,
      balanceAfterC: 40000000, memo: '门店营收 行无疆·天河店',
      bizRef: { type: 'store', id: 1 } }
  ];
  GAME.state.evlog = [
    { seq: 200, day: 212, min: 690, kind: 'sale', actor: '天河店收银台',
      storeId: 1, payload: {}, causeSeq: 102 }
  ];
  GAME.state.inventory.orders = [
    { id: 'CG-20261129-011', docNo: 'CG-20261129-011', day: 210,
      supplier: '广州鲜供', totalYuan: 64000, status: '已到货' }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  trace: (GAME.state.cross && GAME.state.cross.trace435) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.trace435)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('逐笔追溯读现账：来源去向单号关联单摆清，暂缺明说，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'trace435View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.checkedCount).toBe(5);
  expect(v.group.inYuan30).toBe(180000);
  expect(v.group.outYuan30).toBe(99000);
  expect(v.rows.length).toBe(6);
  expect(v.rows[0].memo).toContain('房租');
  const rev = v.rows.find(r => r.docNo === 'YS-20261201-021' && r.amountYuan > 0);
  const v1 = J(g, `trace435View(${JSON.stringify(rev.key)})`);
  expect(v1.sel).toMatchObject({ who: '行无疆·天河店', acctName: '门店营收',
    amountYuan: 120000, direction: '进账', docNo: 'YS-20261201-021',
    dateTxt: '2026年12月1日' });
  expect(v1.sel.chainTxt).toContain('行无疆·天河店');
  expect(v1.sel.chainTxt).toContain('公司现金');
  expect(v1.sel.relatedDocs).toContain('CG-20261129-011');
  const relText = v1.sel.related.map(r => r.text).join('');
  expect(relText).toContain('食材采购');
  expect(relText).toContain('营收退款');
  expect(relText).toContain('天河店收银台');
  expect(v1.sel.upstream.length).toBeGreaterThan(0);
  expect(v1.sel.downstream.length).toBeGreaterThan(0);
  const food = v.rows.find(r => r.docNo === 'CG-20261129-011');
  const vFood = J(g, `trace435View(${JSON.stringify(food.key)})`);
  expect(vFood.sel.orderTxt).toContain('广州鲜供');
  const bj = v.rows.find(r => r.who.includes('北京1店'));
  expect(bj.docNo).toBe(null);
  expect(bj.missing.join('')).toContain('单号暂缺');
  expect(bj.missing.join('')).toContain('记完这笔账上现金暂缺');
  const rent = v.rows.find(r => r.acctName === '房租');
  expect(rent.missing.join('')).toContain('对方暂缺');
  expect(v.steps.audit).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 300, totalYuan: 1500 });
  expect(v.steps.spot).toMatchObject(
    { can: true, baseYuan: 600, subYuan: 150, totalYuan: 750 });
  const html = ev(g, 'trace435CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-t435-act');
  expect(html).toContain('一笔钱从哪来到哪去');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `trace435Help('audit')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1500);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `trace435Help('audit')`);
  const r = J(g, `trace435Help('audit', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('QA-20261203-001');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1500);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-150000);
  expect(hit.bizRef).toEqual({ type: 'trace435', id: 'hq' });
  expect(hit.memo).toContain('请会计逐笔对账');
  /* 干预钱不进近三十天追溯合计重复算 */
  expect(J(g, 'trace435View()').group.outYuan30).toBe(99000);
  /* 重复点击：冷却挡下，不双扣 */
  const again = J(g, `trace435Help('spot')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `trace435Help('audit', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1500);
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
    { seq: 300, day: 243, min: 600, acct: 'rev_store', amountC: 8000000,
      balanceAfterC: 57850000, memo: '门店营收 行无疆·天河店',
      bizRef: { type: 'store', id: 1 } });`);
  const v = J(g, 'trace435View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].checkedCountBefore).toBe(5);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `trace435Act('spot')`);
  const r2 = J(g, `trace435Act('spot', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('QB-20270102-002');
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `trace435Help('bogus')`).ok).toBe(false);
  expect(J(g, `trace435Help('audit', true)`).ok).toBe(false); /* 没先问 */
  J(g, `trace435Help('audit')`);
  ev(g, `GAME.state.money.journal.push(
    { seq: 106, day: 214, min: 900, acct: 'misc', amountC: -100000,
      memo: '杂项', bizRef: { type: 'hq', id: 'hq' } });`);
  const drift = J(g, `trace435Help('audit', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  ev(g, 'GAME.state.money.journal.pop(); GAME.state.money.cash = 100;');
  J(g, `trace435Help('audit')`);
  expect(J(g, `trace435Help('audit', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  /* 流水暂缺时不办 */
  ev(g, 'GAME.state.money.journal = null;');
  expect(J(g, `trace435Help('audit')`).ok).toBe(false);
  expect(J(g, 'trace435View()').known).toBe(false);
  ev(g, `GAME.state.money.journal = ${JSON.stringify(before.journal)};`);
  J(g, `trace435Help('audit')`);
  const r = J(g, `trace435Help('audit', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.trace435');
  const fake = { ...saved.entries[0], docNo: 'QA-20261203-777', seqNo: 777 };
  ev(g, `trace435Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, 'trace435View()');
  expect(v.history[0].docNo).toBe('QA-20261203-001');
  expect(v.history.some(e => e.docNo === 'QA-20261203-777')).toBe(false);
  ev(g, `trace435Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g, 'trace435View()').history[0].docNo).toBe('QA-20261203-001');
  expect(J(g, `trace435Help('spot')`).msg).toContain('2027年1月2日');
  ev(g, 'trace435Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
