/* twin v4.47 · 区域经营分析会议（meeting447.js）阶段五
 * 会议深化第二种：运营总监、财务经理、人力经理按区域
 * 摆门店数/本月营收流水/单量/评分读真账发言（城市归
 * 六大区，流水按门店对到区域，对不上的明说没分到区
 * 域，暂缺不编数），意见不全赞同；高管经营会议已开、
 * 其余四类明说后续再开。老板下达决议二选一（派督导
 * 去评分最低的区域盯两周/逐区对细本月营收流水再定区
 * 域预算，两步确认、公司现金 misc 一处出口留单号
 * RA/RB、隔三十天、拒绝零副作用）；一个月回看只对照
 * 不归因。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。5 家有档案门店：广州 2 家
 * （华南，昨日 500 单、评分均值 3.7 分、编制合计 11 人）、
 * 上海 1 家（华东，400 单、4.6 分、编制 12 人）、北京 1 家
 * （华北，100 单、4.2 分、编制 4 人）、1 家城市还没对上。
 * 本月堂食营收流水：华南进账 ¥60,000、退款冲减 ¥5,000，
 * 净额 ¥55,000；华东 ¥40,000；另有 ¥10,000 对不上门店、
 * 没分到区域；华北还没记到流水。现金 ¥60,000。决议花费
 * 照有档案门店数算：派督导底钱 ¥1,500+每家 ¥40×5=
 * ¥1,700，逐区对账底钱 ¥1,000+每家 ¥25×5=¥1,125。 */
function fresh(opts = {}) {
  const g = createGame();
  if (opts.exec) load(g, 'org-exec-ops.js');
  load(g, 'ledger.js');
  load(g, 'meeting447.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 60000;
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 6000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: -500000, memo: '顾客退款冲减',
      bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 4000000, memo: '门店营收',
      bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'rev_store', amountC: 1000000, memo: '门店营收',
      bizRef: { type: 'store', id: 99 } } ];
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, city: '广州', status: '营业中', rating: 3.6, staff: 6,
      lastDay: { orders: 300 } },
    { id: 2, city: '广州', status: '营业中', rating: 3.8, staff: 5,
      lastDay: { orders: 200 } },
    { id: 3, city: '上海', status: '营业中', rating: 4.6, staff: 12,
      lastDay: { orders: 400 } },
    { id: 4, city: '北京', status: '营业中', rating: 4.2, staff: 4,
      lastDay: { orders: 100 } },
    { id: 5, status: '装修中', rating: 0, staff: 0, lastDay: {} } ];
  GAME.state.employees.list = [
    { name: '甲', status: '在职' }, { name: '乙', status: '在职' },
    { name: '丙', status: '离职' } ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  m447: (GAME.state.cross && GAME.state.cross.meeting447) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.meeting447)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('会议类型与各区域读真账：门店数/营收流水/单量/评分按区摆，三位发言只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'meeting447View()');
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.types.map(t => t.name)).toEqual(['高管经营会议', '部门工作会议',
    '区域经营分析会议', '新店扩张评审', '年度经营计划', '重大经营风险讨论']);
  expect(v.types.filter(t => t.open).map(t => t.name))
    .toEqual(['高管经营会议', '区域经营分析会议']);
  v.types.filter(t => !t.open).forEach(t => expect(t.note).toContain('后续'));
  expect(J(g, `meeting447SetType('expand')`).ok).toBe(false);
  expect(J(g, `meeting447SetType('expand')`).msg).toContain('后续');
  expect(J(g, `meeting447SetType('region')`).ok).toBe(true);
  const byName = n => v.regions.find(r => r.name === n);
  expect(byName('华南')).toMatchObject({ storesListed: 2, storesOpen: 2,
    ordersYesterday: 500, ratingAvg: 3.7, revYuan: 55000 });
  expect(byName('华东')).toMatchObject({ storesListed: 1,
    ordersYesterday: 400, ratingAvg: 4.6, revYuan: 40000 });
  expect(byName('华北').storesListed).toBe(1);
  expect(byName('华北').revYuan).toBeNull();
  expect(byName('华北').text).toContain('暂缺');
  expect(byName('华中').storesListed).toBe(0);
  expect(byName('西南').storesListed).toBe(0);
  expect(byName('西北').storesListed).toBe(0);
  expect(v.unassignedStores).toBe(1);
  expect(v.unassignedRevYuan).toBe(10000);
  expect(v.missing.join('')).toContain('没分到区域');
  expect(v.speakers.map(s => s.title)).toEqual(['运营总监', '财务经理', '人力经理']);
  expect(v.speakers.map(s => s.name)).toEqual(['王建国', '郑会计', '林小梅']);
  const by = r => v.speakers.find(s => s.role === r);
  expect(by('ops').lines.join('')).toContain('华南');
  expect(by('ops').lines.join('')).toContain('3.7 分');
  expect(by('fin').lines.join('')).toContain('¥55,000');
  expect(by('fin').lines.join('')).toContain('没分到区域');
  expect(by('hr').lines.join('')).toContain('在职 2 人');
  expect(by('hr').lines.join('')).toContain('华北');
  /* 华南评分低、现金紧又有流水没分到区域、华北编制小：三位都提醒 */
  expect(by('ops').stance).toBe('提醒');
  expect(by('fin').stance).toBe('提醒');
  expect(by('hr').stance).toBe('提醒');
  expect(v.speakers.every(s => s.stance === '赞同')).toBe(false);
  v.speakers.forEach(s => {
    expect(s.styleLabel).toBeNull();
    expect(s.styleNote).toContain('按职责发言');
  });
  expect(v.steps.support).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 200, totalYuan: 1700,
      targetRegion: '华南' });
  expect(v.steps.budget).toMatchObject(
    { can: true, baseYuan: 1000, subYuan: 125, totalYuan: 1125 });
  const html = ev(g, 'meeting447CardHTML()');
  expect(html).toContain('区域经营分析会议');
  expect(html).toContain('华南');
  expect(html).toContain('华东');
  expect(html).toContain('暂缺');
  expect(html).toContain('新店扩张评审');
  expect(html).toContain('后续');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-m447-act');
  expect(html).toContain('派督导去评分最低的区域盯两周');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('性格读负责人行事风格账；各区账好也留保留意见，不全赞同', () => {
  const g = fresh({ exec: true });
  ev(g, `
  GAME.state.money.cash = 5000000;
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 6000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 4000000, memo: '门店营收',
      bizRef: { type: 'store', id: 3 } } ];
  GAME.state.stores.list = [
    { id: 1, city: '广州', status: '营业中', rating: 4.8, staff: 12,
      lastDay: { orders: 300 } },
    { id: 3, city: '上海', status: '营业中', rating: 4.9, staff: 13,
      lastDay: { orders: 200 } } ];`);
  const v = J(g, 'meeting447View()');
  v.speakers.forEach(s => {
    expect(['保守', '稳健', '激进']).toContain(s.styleLabel);
    expect(s.styleNote).toContain(s.styleLabel);
    expect(s.stance).toBe('保留');
    expect(s.opinion).toContain('但');
  });
  expect(v.speakers.every(s => s.stance === '赞同')).toBe(false);
});

test('账暂缺明说：发言不编数，决议不花钱', () => {
  const g = fresh();
  ev(g, `
  GAME.state.money.cash = 'x';
  GAME.state.money.journal = null;
  GAME.state.stores.total = null;
  GAME.state.stores.list = null;
  GAME.state.employees.list = null;`);
  const before = snap(g);
  const v = J(g, 'meeting447View()');
  v.speakers.forEach(s => {
    expect(s.lines.join('')).toContain('暂缺');
    expect(s.missing.length).toBeGreaterThan(0);
    expect(s.opinion).toContain('暂缺');
  });
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.support.can).toBe(false);
  expect(v.steps.budget.can).toBe(false);
  expect(J(g, `meeting447Help('support')`).ok).toBe(false);
  expect(J(g, `meeting447Help('budget', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('决议二选一：先问、变价拒绝、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `meeting447Help('support', true)`).ok).toBe(false); /* 没先问 */
  const ask = J(g, `meeting447Help('support')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1700);
  expect(ask.msg).toContain('华南');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 59999;');
  const drift = J(g, `meeting447Help('support', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(59999);
  ev(g, 'GAME.state.money.cash = 60000;');
  J(g, `meeting447Help('support')`);
  const r = J(g, `meeting447Help('support', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('RA-20261203-001');
  expect(r.targetRegion).toBe('华南');
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 1700);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-170000);
  expect(hit.bizRef).toEqual({ type: 'meeting447', id: 'hq' });
  expect(hit.memo).toContain('派督导去评分最低的区域盯两周');
  expect(hit.memo).toContain('区域华南');
  const again = J(g, `meeting447Help('budget')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `meeting447Help('support', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 1700);
  adv(g, 30);
  const v = J(g, 'meeting447View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].storesBefore).toBe(5);
  expect(v.history[0].targetRegion).toBe('华南');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  ev(g, `GAME.state.money.journal.push({ day: 244, acct: 'rev_store',
    amountC: 8000000, memo: '门店营收', bizRef: { type: 'store', id: 1 } });`);
  J(g, `meeting447Act('budget')`);
  const r2 = J(g, `meeting447Act('budget', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('RB-20270102-002');
  expect(r2.totalYuan).toBe(1125);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，已退回不复活，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `meeting447Help('bogus')`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `meeting447Help('support')`);
  expect(J(g, `meeting447Help('support', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 60000;');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  J(g2, `meeting447Help('support')`);
  const r = J(g2, `meeting447Help('support', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.meeting447');
  const fake = { ...saved.entries[0], docNo: 'RA-20261203-777', seqNo: 777 };
  ev(g2, `meeting447Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g2, 'meeting447View()');
  expect(v.history[0].docNo).toBe('RA-20261203-001');
  expect(v.history.some(e => e.docNo === 'RA-20261203-777')).toBe(false);
  ev(g2, `meeting447Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'meeting447View()').history[0].docNo).toBe('RA-20261203-001');
  expect(J(g2, `meeting447Help('budget')`).msg).toContain('2027年1月2日');
  ev(g2, `GAME.state.money.journal.push({ day: 214, acct: 'misc',
    amountC: 170000, memo: '办事费退回（单号 RA-20261203-001）',
    bizRef: { type: 'meeting447', id: 'hq' } });`);
  ev(g2, `meeting447Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'meeting447View()').history.length).toBe(0);
  ev(g2, 'meeting447Restore(undefined)');
  expect(hasKey(g2)).toBe(false);
});
