/* twin v4.51 · 新店扩张评审会议（meeting451.js）阶段五
 * 会议深化第三种：拓展总监、财务经理、运营总监摆现有
 * 门店数（有档案/总数差额明说）、各城市门店分布、本
 * 月营收流水、昨日单量、评分、公司现金读真账发言
 * （流水按门店对到城市，对不上的明说没分到城市，暂
 * 缺不编数），意见不全赞同；高管经营、区域经营分析
 * 已开、其余三类明说后续再开。老板下达决议二选一
 * （派人去门店最少的已布局城市踩点看铺/逐店复核昨
 * 日单量与评分再定扩张节奏，两步确认、公司现金 misc
 * 一处出口留单号 KA/KB、隔三十天、拒绝零副作用）；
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

/* 游戏日 214 = 2026年12月3日。5 家有档案门店：广州 2 家
 * （昨日 500 单、评分均值 3.7 分）、上海 1 家（400 单、
 * 4.6 分）、北京 1 家（100 单、4.2 分）、1 家城市还没对
 * 上；全国总数 68 家，其余 63 家分布暂缺。门店最少的已
 * 布局城市：上海与北京同为 1 家、营业中同为 1 家，按城
 * 名排上海在前，认上海。本月堂食营收流水：广州进账
 * ¥60,000、退款冲减 ¥5,000，净额 ¥55,000；上海 ¥40,000；
 * 另有 ¥10,000 对不上门店、没分到城市；北京还没记到流
 * 水。现金 ¥60,000。决议花费照有档案门店数算：派人踩
 * 点底钱 ¥2,000+每家 ¥30×5=¥2,150，逐店复核底钱
 * ¥1,200+每家 ¥25×5=¥1,325。 */
function fresh(opts = {}) {
  const g = createGame();
  if (opts.exec) load(g, 'org-exec-ops.js');
  load(g, 'ledger.js');
  load(g, 'meeting451.js');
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
    { id: 5, status: '装修中', rating: 0, staff: 0, lastDay: {} } ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  m451: (GAME.state.cross && GAME.state.cross.meeting451) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.meeting451)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('会议类型与各城市读真账：门店数差额/分布/营收流水/单量/评分/现金摆明，三位发言只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'meeting451View()');
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.types.map(t => t.name)).toEqual(['高管经营会议', '部门工作会议',
    '区域经营分析会议', '新店扩张评审', '年度经营计划', '重大经营风险讨论']);
  expect(v.types.filter(t => t.open).map(t => t.name))
    .toEqual(['高管经营会议', '区域经营分析会议', '新店扩张评审']);
  v.types.filter(t => !t.open).forEach(t => expect(t.note).toContain('后续'));
  expect(J(g, `meeting451SetType('dept')`).ok).toBe(false);
  expect(J(g, `meeting451SetType('dept')`).msg).toContain('后续');
  expect(J(g, `meeting451SetType('region')`).ok).toBe(false);
  expect(J(g, `meeting451SetType('expand')`).ok).toBe(true);
  const byCity = n => v.cities.find(c => c.city === n);
  expect(byCity('广州')).toMatchObject({ storesListed: 2, storesOpen: 2,
    ordersYesterday: 500, ratingAvg: 3.7, revYuan: 55000 });
  expect(byCity('上海')).toMatchObject({ storesListed: 1,
    ordersYesterday: 400, ratingAvg: 4.6, revYuan: 40000 });
  expect(byCity('北京').storesListed).toBe(1);
  expect(byCity('北京').revYuan).toBeNull();
  expect(byCity('北京').text).toContain('暂缺');
  expect(v.cities[0].city).toBe('广州'); /* 门店多的排前头 */
  expect(v.unassignedStores).toBe(1);
  expect(v.unassignedRevYuan).toBe(10000);
  expect(v.missing.join('')).toContain('没分到城市');
  expect(v.missing.join('')).toContain('其余 63 家分布暂缺');
  expect(v.text).toContain('全国 68 家门店');
  expect(v.text).toContain('账上现金 ¥60,000');
  expect(v.speakers.map(s => s.title)).toEqual(['拓展总监', '财务经理', '运营总监']);
  expect(v.speakers.map(s => s.name)).toEqual(['刘志强', '郑会计', '王建国']);
  const by = r => v.speakers.find(s => s.role === r);
  expect(by('exp').lines.join('')).toContain('广州 2 家');
  expect(by('exp').lines.join('')).toContain('门店最少的是上海');
  expect(by('exp').lines.join('')).toContain('其余 63 家还没建档案、分布暂缺');
  expect(by('fin').lines.join('')).toContain('¥105,000');
  expect(by('fin').lines.join('')).toContain('没分到城市');
  expect(by('ops').lines.join('')).toContain('3.7 分');
  expect(by('ops').lines.join('')).toContain('昨日一共 1000 单');
  /* 上海只有一家店、现金紧又有流水没分到城市、广州评分低：三位都提醒 */
  expect(by('exp').stance).toBe('提醒');
  expect(by('fin').stance).toBe('提醒');
  expect(by('ops').stance).toBe('提醒');
  expect(v.speakers.every(s => s.stance === '赞同')).toBe(false);
  v.speakers.forEach(s => {
    expect(s.styleLabel).toBeNull();
    expect(s.styleNote).toContain('按职责发言');
  });
  expect(v.steps.scout).toMatchObject(
    { can: true, baseYuan: 2000, subYuan: 150, totalYuan: 2150,
      targetCity: '上海' });
  expect(v.steps.review).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 125, totalYuan: 1325,
      targetCity: '各店' });
  const html = ev(g, 'meeting451CardHTML()');
  expect(html).toContain('新店扩张评审会议');
  expect(html).toContain('广州');
  expect(html).toContain('上海');
  expect(html).toContain('暂缺');
  expect(html).toContain('部门工作会议');
  expect(html).toContain('后续');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-m451-act');
  expect(html).toContain('派人去门店最少的已布局城市踩点看铺');
  expect(html).toContain('逐店复核昨日单量与评分再定扩张节奏');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('性格读负责人行事风格账；账看着好也留保留意见，不全赞同', () => {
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
    { id: 2, city: '广州', status: '营业中', rating: 4.7, staff: 11,
      lastDay: { orders: 200 } },
    { id: 3, city: '上海', status: '营业中', rating: 4.9, staff: 13,
      lastDay: { orders: 200 } },
    { id: 4, city: '上海', status: '营业中', rating: 4.6, staff: 10,
      lastDay: { orders: 150 } } ];`);
  const v = J(g, 'meeting451View()');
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
  GAME.state.stores.list = null;`);
  const before = snap(g);
  const v = J(g, 'meeting451View()');
  v.speakers.forEach(s => {
    expect(s.lines.join('')).toContain('暂缺');
    expect(s.missing.length).toBeGreaterThan(0);
    expect(s.opinion).toContain('暂缺');
  });
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.scout.can).toBe(false);
  expect(v.steps.review.can).toBe(false);
  expect(J(g, `meeting451Help('scout')`).ok).toBe(false);
  expect(J(g, `meeting451Help('review', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('决议二选一：先问、变价拒绝、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `meeting451Help('scout', true)`).ok).toBe(false); /* 没先问 */
  const ask = J(g, `meeting451Help('scout')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2150);
  expect(ask.msg).toContain('上海');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 59999;');
  const drift = J(g, `meeting451Help('scout', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(59999);
  ev(g, 'GAME.state.money.cash = 60000;');
  J(g, `meeting451Help('scout')`);
  const r = J(g, `meeting451Help('scout', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('KA-20261203-001');
  expect(r.targetCity).toBe('上海');
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 2150);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-215000);
  expect(hit.bizRef).toEqual({ type: 'meeting451', id: 'hq' });
  expect(hit.memo).toContain('派人去门店最少的已布局城市踩点看铺');
  expect(hit.memo).toContain('城市上海');
  const again = J(g, `meeting451Help('review')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `meeting451Help('scout', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 2150);
  adv(g, 30);
  const v = J(g, 'meeting451View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].storesBefore).toBe(5);
  expect(v.history[0].targetCity).toBe('上海');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `meeting451Act('review')`);
  const r2 = J(g, `meeting451Act('review', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('KB-20270102-002');
  expect(r2.totalYuan).toBe(1325);
  expect(r2.targetCity).toBe('各店');
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，已退回不复活，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `meeting451Help('bogus')`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `meeting451Help('scout')`);
  expect(J(g, `meeting451Help('scout', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 60000;');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  J(g2, `meeting451Help('scout')`);
  const r = J(g2, `meeting451Help('scout', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.meeting451');
  const fake = { ...saved.entries[0], docNo: 'KA-20261203-777', seqNo: 777 };
  ev(g2, `meeting451Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g2, 'meeting451View()');
  expect(v.history[0].docNo).toBe('KA-20261203-001');
  expect(v.history.some(e => e.docNo === 'KA-20261203-777')).toBe(false);
  ev(g2, `meeting451Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'meeting451View()').history[0].docNo).toBe('KA-20261203-001');
  expect(J(g2, `meeting451Help('review')`).msg).toContain('2027年1月2日');
  ev(g2, `GAME.state.money.journal.push({ day: 214, acct: 'misc',
    amountC: 215000, memo: '办事费退回（单号 KA-20261203-001）',
    bizRef: { type: 'meeting451', id: 'hq' } });`);
  ev(g2, `meeting451Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'meeting451View()').history.length).toBe(0);
  ev(g2, 'meeting451Restore(undefined)');
  expect(hasKey(g2)).toBe(false);
});
