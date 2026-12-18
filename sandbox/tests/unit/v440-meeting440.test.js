/* twin v4.40 · 会议室（meeting440.js）阶段五一步：
 * 总部会议室开高管经营会议，财务经理、运营总监、人力
 * 经理按职责读真账发言（现金/本月营收流水净额/门店数/
 * 单量/评分/食材见底/在职人数），姓名读总部名册，性格
 * 读负责人行事风格账、读不到明说按职责发言；意见由真
 * 账派生，账好也留保留意见，不全赞同。其余五类会议明
 * 说后续再开。玩家下达决议二选一（盯紧高峰出餐并一周
 * 后复盘/先对细本月账目再议扩张，两步确认、公司现金
 * misc 一处出口留单号 MT/MR、隔三十天、拒绝零副作用）；
 * 一个月回看只对照不归因。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。3 家有档案门店（2 家营业
 * 中），昨日单量 500 单，评分均值 3.7 分，店员平均每家
 * 5.5 人；本月堂食营收流水 ¥100,000、退款冲减 ¥5,000，
 * 净额 ¥95,000；现金 ¥60,000 比本月营收还紧。决议花费
 * 照有档案门店数算：盯高峰底钱 ¥1,500+每家 ¥40×3=
 * ¥1,620，对细账目底钱 ¥1,000+每家 ¥25×3=¥1,075。 */
function fresh(opts = {}) {
  const g = createGame();
  if (opts.exec) load(g, 'org-exec-ops.js');
  load(g, 'ledger.js');
  load(g, 'meeting440.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 60000;
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 10000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: -500000, memo: '顾客退款冲减',
      bizRef: { type: 'store', id: 1 } } ];
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, status: '营业中', rating: 3.6, staff: 6,
      lastDay: { orders: 300 } },
    { id: 2, status: '营业中', rating: 3.8, staff: 5,
      lastDay: { orders: 200 } },
    { id: 3, status: '装修中', rating: 0, staff: 0, lastDay: {} } ];
  GAME.state.employees.list = [
    { name: '甲', status: '在职' }, { name: '乙', status: '在职' },
    { name: '丙', status: '离职' } ];
  GAME.state.inventory.items = [
    ['牛肉', 'kg', 10, 1], ['米', 'kg', 10, 9] ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  m440: (GAME.state.cross && GAME.state.cross.meeting440) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.meeting440)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('会议类型与三位负责人读真账发言：姓名读名册，意见由账派生，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'meeting440View()');
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.types.map(t => t.name)).toEqual(['高管经营会议', '部门工作会议',
    '区域经营分析', '新店扩张评审', '年度经营计划', '重大经营风险讨论']);
  expect(v.types.filter(t => t.open).map(t => t.name)).toEqual(['高管经营会议']);
  v.types.filter(t => !t.open).forEach(t => expect(t.note).toContain('后续'));
  expect(J(g, `meeting440SetType('expand')`).ok).toBe(false);
  expect(J(g, `meeting440SetType('expand')`).msg).toContain('后续');
  expect(v.speakers.map(s => s.title)).toEqual(['财务经理', '运营总监', '人力经理']);
  expect(v.speakers.map(s => s.name)).toEqual(['郑会计', '王建国', '林小梅']);
  const by = r => v.speakers.find(s => s.role === r);
  expect(by('fin').lines.join('')).toContain('¥60,000');
  expect(by('fin').lines.join('')).toContain('¥95,000');
  expect(by('fin').lines.join('')).toContain('68 家');
  expect(by('ops').lines.join('')).toContain('500 单');
  expect(by('ops').lines.join('')).toContain('3.7 分');
  expect(by('ops').lines.join('')).toContain('1 样食材快见底');
  expect(by('hr').lines.join('')).toContain('在职 2 人');
  expect(by('hr').lines.join('')).toContain('11 人');
  /* 现金紧、评分低、人手紧：三位都提醒，不全赞同 */
  expect(by('fin').stance).toBe('提醒');
  expect(by('fin').opinion).toContain('现金');
  expect(by('ops').stance).toBe('提醒');
  expect(by('ops').opinion).toMatch(/评分|见底/);
  expect(by('hr').stance).toBe('提醒');
  expect(by('hr').opinion).toContain('人手');
  expect(v.speakers.every(s => s.stance === '赞同')).toBe(false);
  /* 性格账不在场：明说按职责发言，不编性格 */
  v.speakers.forEach(s => {
    expect(s.styleLabel).toBeNull();
    expect(s.styleNote).toContain('按职责发言');
  });
  expect(v.steps.peak).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 120, totalYuan: 1620 });
  expect(v.steps.ledger).toMatchObject(
    { can: true, baseYuan: 1000, subYuan: 75, totalYuan: 1075 });
  const html = ev(g, 'meeting440CardHTML()');
  expect(html).toContain('会议室');
  expect(html).toContain('高管经营会议');
  expect(html).toContain('新店扩张评审');
  expect(html).toContain('后续');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-m440-act');
  expect(html).toContain('盯紧高峰出餐并一周后复盘');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('性格读负责人行事风格账；账好也留保留意见，不全赞同', () => {
  const g = fresh({ exec: true });
  ev(g, `
  GAME.state.money.cash = 5000000;
  GAME.state.stores.list = [
    { id: 1, status: '营业中', rating: 4.8, staff: 12,
      lastDay: { orders: 300 } },
    { id: 2, status: '营业中', rating: 4.9, staff: 13,
      lastDay: { orders: 200 } } ];
  GAME.state.inventory.items = [['牛肉', 'kg', 10, 9]];`);
  const v = J(g, 'meeting440View()');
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
  GAME.state.employees.list = null;
  GAME.state.inventory.items = null;`);
  const before = snap(g);
  const v = J(g, 'meeting440View()');
  v.speakers.forEach(s => {
    expect(s.lines.join('')).toContain('暂缺');
    expect(s.missing.length).toBeGreaterThan(0);
    expect(s.opinion).toContain('暂缺');
  });
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.peak.can).toBe(false);
  expect(v.steps.ledger.can).toBe(false);
  expect(J(g, `meeting440Help('peak')`).ok).toBe(false);
  expect(J(g, `meeting440Help('ledger', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('决议二选一：先问、变价拒绝、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `meeting440Help('peak', true)`).ok).toBe(false); /* 没先问 */
  const ask = J(g, `meeting440Help('peak')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1620);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  /* 问完现金变了样：拒绝重确认，不扣款 */
  ev(g, 'GAME.state.money.cash = 59999;');
  const drift = J(g, `meeting440Help('peak', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(59999);
  ev(g, 'GAME.state.money.cash = 60000;');
  J(g, `meeting440Help('peak')`);
  const r = J(g, `meeting440Help('peak', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('MT-20261203-001');
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 1620);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-162000);
  expect(hit.bizRef).toEqual({ type: 'meeting440', id: 'hq' });
  expect(hit.memo).toContain('盯紧高峰出餐并一周后复盘');
  const again = J(g, `meeting440Help('ledger')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `meeting440Help('peak', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 1620);
  adv(g, 30);
  const v = J(g, 'meeting440View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].storesBefore).toBe(3);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  /* 到了新的一月，本月营收流水重新记上，再下对细账目的决议 */
  ev(g, `GAME.state.money.journal.push({ day: 244, acct: 'rev_store',
    amountC: 8000000, memo: '门店营收', bizRef: { type: 'store', id: 1 } });`);
  J(g, `meeting440Act('ledger')`);
  const r2 = J(g, `meeting440Act('ledger', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('MR-20270102-002');
  expect(r2.totalYuan).toBe(1075);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，已退回不复活，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `meeting440Help('bogus')`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `meeting440Help('peak')`);
  expect(J(g, `meeting440Help('peak', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 60000;');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  J(g2, `meeting440Help('peak')`);
  const r = J(g2, `meeting440Help('peak', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.meeting440');
  const fake = { ...saved.entries[0], docNo: 'MT-20261203-777', seqNo: 777 };
  ev(g2, `meeting440Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g2, 'meeting440View()');
  expect(v.history[0].docNo).toBe('MT-20261203-001');
  expect(v.history.some(e => e.docNo === 'MT-20261203-777')).toBe(false);
  /* entries 丢失、凭证还在：照凭证重建，冷却不失效 */
  ev(g2, `meeting440Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'meeting440View()').history[0].docNo).toBe('MT-20261203-001');
  expect(J(g2, `meeting440Help('ledger')`).msg).toContain('2027年1月2日');
  /* 已退回的不复活 */
  ev(g2, `GAME.state.money.journal.push({ day: 214, acct: 'misc',
    amountC: 162000, memo: '办事费退回（单号 MT-20261203-001）',
    bizRef: { type: 'meeting440', id: 'hq' } });`);
  ev(g2, `meeting440Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'meeting440View()').history.length).toBe(0);
  ev(g2, 'meeting440Restore(undefined)');
  expect(hasKey(g2)).toBe(false);
});
