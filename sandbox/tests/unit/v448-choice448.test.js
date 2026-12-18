/* twin v4.48 · 客人为什么选这家店（choice448.js）阶段二
 * 消费者动态选择一步：总部卡按现账摆价格/距离/品质/
 * 等待/品牌偏好/天气节假日六样选店因素，只读派生，
 * 缺账明说暂缺不编。干预二选一（请评分最低的店逐道
 * 试吃改口/给昨日单量压得最重的店加派高峰帮手两周，
 * 两步确认、公司现金 misc 一处出口留单号 XA/XB、隔
 * 三十天、拒绝零副作用）；一个月回看只对照不归因。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日（周四）。3 家有档案门店：
 * 广州两家坐标相近、上海一家；昨日单量 300/200/400，
 * 营收 15000/8000/24000（客单合计 47000/900≈¥52），
 * 评分 3.6/4.8/4.6（均值 4.3），编制 10/5/12（单量压
 * 得最重的是 2 号店 200/5=40 单/人），排队 9/3/6，
 * 复购 41%。现金 ¥60,000。花费照有档案门店数算：试
 * 吃改口底钱 ¥1,200+每家 ¥35×3=¥1,305；加派帮手底
 * 钱 ¥1,600+每家 ¥45×3=¥1,735。 */
function fresh() {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'choice448.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 60000;
  GAME.state.money.journal = [];
  GAME.state.stats = { repurchase: 41 };
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中',
      rating: 3.6, staff: 10, queue: 9, lat: 23.1291, lng: 113.2644,
      lastDay: { orders: 300, revenue: 15000 } },
    { id: 2, name: '行无疆·广州2店', city: '广州', status: '营业中',
      rating: 4.8, staff: 5, queue: 3, lat: 23.1391, lng: 113.2744,
      lastDay: { orders: 200, revenue: 8000 } },
    { id: 3, name: '行无疆·上海1店', city: '上海', status: '营业中',
      rating: 4.6, staff: 12, queue: 6, lat: 31.2304, lng: 121.4737,
      lastDay: { orders: 400, revenue: 24000 } } ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  c448: (GAME.state.cross && GAME.state.cross.choice448) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.choice448)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('六样选店因素读真账摆出来，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'choice448View()');
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.factors.map(f => f.name)).toEqual(
    ['价格', '距离', '品质', '等待', '品牌偏好', '天气节假日']);
  const by = k => v.factors.find(f => f.key === k);
  expect(by('price').known).toBe(true);
  expect(by('price').text).toContain('¥52');
  expect(by('distance').known).toBe(true);
  expect(by('distance').text).toContain('公里');
  expect(by('quality').text).toContain('4.3 分');
  expect(by('quality').text).toContain('广州1店');
  expect(by('wait').text).toContain('18');
  expect(by('brand').text).toContain('41%');
  /* 天气账不在场（没加载天气那本账）明说暂缺；日子照日历摆 */
  expect(by('weather').text).toContain('暂缺');
  expect(by('weather').text).toContain('周四');
  expect(v.steps.taste).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 105, totalYuan: 1305 });
  expect(v.steps.taste.targetName).toContain('广州1店');
  expect(v.steps.help).toMatchObject(
    { can: true, baseYuan: 1600, subYuan: 135, totalYuan: 1735 });
  expect(v.steps.help.targetName).toContain('广州2店');
  const html = ev(g, 'choice448CardHTML()');
  expect(html).toContain('客人为什么选这家店');
  expect(html).toContain('品牌偏好');
  expect(html).toContain('暂缺');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-c448-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('账暂缺明说：因素不编数，干预不花钱', () => {
  const g = fresh();
  ev(g, `
  GAME.state.money.cash = 'x';
  GAME.state.stats = null;
  GAME.state.stores.total = null;
  GAME.state.stores.list = null;`);
  const before = snap(g);
  const v = J(g, 'choice448View()');
  v.factors.forEach(f => expect(f.text).toContain('暂缺'));
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.taste.can).toBe(false);
  expect(v.steps.help.can).toBe(false);
  expect(J(g, `choice448Help('taste')`).ok).toBe(false);
  expect(J(g, `choice448Help('help', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('干预二选一：先问、变价拒绝、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `choice448Help('taste', true)`).ok).toBe(false); /* 没先问 */
  const ask = J(g, `choice448Help('taste')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1305);
  expect(ask.msg).toContain('广州1店');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 59999;');
  const drift = J(g, `choice448Help('taste', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(59999);
  ev(g, 'GAME.state.money.cash = 60000;');
  J(g, `choice448Help('taste')`);
  const r = J(g, `choice448Help('taste', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('XA-20261203-001');
  expect(r.targetName).toContain('广州1店');
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 1305);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-130500);
  expect(hit.bizRef).toEqual({ type: 'choice448', id: 'hq' });
  expect(hit.memo).toContain('请评分最低的店逐道试吃改口');
  const again = J(g, `choice448Help('help')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `choice448Help('taste', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 1305);
  adv(g, 30);
  const v = J(g, 'choice448View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].storesBefore).toBe(3);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `choice448Act('help')`);
  const r2 = J(g, `choice448Act('help', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('XB-20270102-002');
  expect(r2.totalYuan).toBe(1735);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，已退回不复活，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `choice448Help('bogus')`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `choice448Help('taste')`);
  expect(J(g, `choice448Help('taste', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 60000;');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  J(g2, `choice448Help('taste')`);
  const r = J(g2, `choice448Help('taste', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.choice448');
  const fake = { ...saved.entries[0], docNo: 'XA-20261203-777', seqNo: 777 };
  ev(g2, `choice448Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g2, 'choice448View()');
  expect(v.history[0].docNo).toBe('XA-20261203-001');
  expect(v.history.some(e => e.docNo === 'XA-20261203-777')).toBe(false);
  ev(g2, `choice448Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'choice448View()').history[0].docNo).toBe('XA-20261203-001');
  expect(J(g2, `choice448Help('help')`).msg).toContain('2027年1月2日');
  ev(g2, `GAME.state.money.journal.push({ day: 214, acct: 'misc',
    amountC: 130500, memo: '办事费退回（单号 XA-20261203-001）',
    bizRef: { type: 'choice448', id: 'hq' } });`);
  ev(g2, `choice448Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'choice448View()').history.length).toBe(0);
  ev(g2, 'choice448Restore(undefined)');
  expect(hasKey(g2)).toBe(false);
});
