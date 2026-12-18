/* twin v4.27 · 对手自己怎么做生意（rival427.js）：
 * 对手自有现金/广州门店/员工/打法/势头只读现账，照储备月数
 * 派生扩张/平稳/承压/枯竭与调价开店关店破产风险，不改对手
 * 账、读不到明说暂缺不编；亲手办商圈价格应对或新店选址复核
 * （两步确认、公司现金 misc 一处出口留单号 RW/RX、同对手隔
 * 三十天、拒绝零副作用）；一个月回看不归因。 */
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

/* 游戏日 214 = 2026年12月3日。老广记现金 ¥420万/22店，储备
 * 4200000/(22*55000)=3.5个月平稳；味先生 ¥80万/9店=1.6个月
 * 承压；弱小记 ¥10万/5店=0.4个月枯竭、枯竭已20天；退场记
 * 已退出；缺账记现金没记。价格应对老广记 1500+100*22=3700，
 * 选址复核 1000+80*22=2760。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'rival427.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城',
      kind: '粤菜', mgr: '陈店长', status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村',
      kind: '快餐', mgr: '王店长', status: '营业中' }
  ];
  GAME.state.rivals = {
    brands: [
      { id: 'laoguang', name: '老广记', trait: '快速扩张', cash: 4200000,
        aggr: 75, priceIdx: 0.95, quality: 70, storesGZ: 22, kind: '粤菜',
        stance: '进攻', dynamic: '老字号品牌 · 推出平价快餐线',
        company: { strategy: '扩张型', staff: 264, momentum: 60,
          baseStores: 20, peakStores: 22, opened: 2, closed: 0,
          acquired: 0, sold: 0, distressDays: 0, lastMove: '又在江南西盘下一间新店' } },
      { id: 'weixiansheng', name: '味先生', trait: '低价走量', cash: 800000,
        aggr: 80, priceIdx: 0.85, quality: 62, storesGZ: 9, kind: '快餐',
        stance: '进攻', dynamic: '工作日双人餐 6.8 折促销中',
        company: { strategy: '价格型', staff: 99, momentum: 44,
          baseStores: 9, peakStores: 10, opened: 0, closed: 1,
          acquired: 0, sold: 0, distressDays: 0, lastMove: '降价做活动抢客' } },
      { id: 'ruoxiao', name: '弱小记', trait: '小本经营', cash: 100000,
        aggr: 40, priceIdx: 1.0, quality: 58, storesGZ: 5, kind: '快餐',
        stance: '守势', dynamic: '手头很紧',
        company: { strategy: '保守型', staff: 50, momentum: 28,
          baseStores: 7, peakStores: 7, opened: 0, closed: 2,
          acquired: 0, sold: 0, distressDays: 20, lastMove: '关掉一家店止血' } },
      { id: 'tuichang', name: '退场记', trait: '', cash: 0,
        aggr: 0, priceIdx: 1.0, quality: 50, storesGZ: 0, kind: '粤菜',
        stance: '已退出', exited: true, dynamic: '',
        company: { strategy: '保守型', staff: 0, momentum: 10,
          opened: 0, closed: 3, distressDays: 40, lastMove: '' } },
      { id: 'quezheng', name: '缺账记', trait: '', cash: null,
        aggr: 50, priceIdx: 1.0, quality: 60, storesGZ: 4, kind: '茶楼',
        stance: '进攻', dynamic: '', company: null }
    ],
    stores: [
      { id: 'rs-laoguang-jnx', brandId: 'laoguang', name: '老广记·江南西店',
        zone: '江南西商圈', kind: '粤菜', anchorStoreId: 1, distKm: 1.1,
        state: '营业中', seats: 70 },
      { id: 'rs-wei-kechun', brandId: 'weixiansheng', name: '味先生·客村店',
        zone: '客村商圈', kind: '快餐', anchorStoreId: 2, distKm: 0.9,
        state: '营业中', seats: 60 }
    ],
    pressure: {}, log: []
  };
  GAME.state.money.journal = [];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, rivals: GAME.state.rivals,
  chain: (GAME.state.cross && GAME.state.cross.rival427) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.rival427)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('对手自有资金财务只读派生：储备/调价开店关店/破产风险，只看不落键不改对手账', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `rival427View('laoguang')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.sel).toMatchObject({ id: 'laoguang', phase: 'steady',
    cashYuan: 4200000, storesGZ: 22, staff: 264, strategy: '扩张型',
    reserveMonths: 3.5, nearCount: 1, opened: 2, closed: 0 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['funds', 'stores', 'price', 'decision', 'risk', 'impact', 'opportunity', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('老广记');
  expect(chainText).toContain('不重复算');
  expect(v.steps.price).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 2200, totalYuan: 3700 });
  expect(v.steps.site).toMatchObject(
    { can: true, baseYuan: 1000, subYuan: 1760, totalYuan: 2760 });
  expect(J(g, `rival427View('weixiansheng')`).sel).toMatchObject(
    { phase: 'pressured', reserveMonths: 1.6 });
  const weak = J(g, `rival427View('ruoxiao')`);
  expect(weak.sel.phase).toBe('distress');
  expect(weak.chain.find(s => s.key === 'risk').text).toContain('倒闭');
  expect(J(g, `rival427View('tuichang')`).sel.phase).toBe('exited');
  expect(J(g, `rival427View('quezheng')`).sel.phase).toBe('missing');
  const html = ev(g, 'rival427CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-riv427-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('对手账暂缺明说不编：没对手账不摆假对手，干预办不了零副作用', () => {
  const g = fresh();
  ev(g, 'GAME.state.rivals = null;');
  const before = snap(g);
  const v = J(g, 'rival427View()');
  expect(v.known).toBe(false);
  expect(v.sel).toBeNull();
  expect(v.missing.join('')).toContain('暂缺');
  expect(J(g, `rival427Help('laoguang', 'price')`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看不归因', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `rival427Help('laoguang', 'price')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(3700);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `rival427Help('laoguang', 'price')`);
  const r = J(g, `rival427Help('laoguang', 'price', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('RW-20261203-001');
  expect(r.cashBefore).toBe(4200000);
  expect(r.storesBefore).toBe(22);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3700);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-370000);
  expect(hit.bizRef).toEqual({ type: 'rival427', id: 'laoguang' });
  expect(hit.memo).toContain('商圈价格应对');
  /* 干预不改对手账 */
  expect(J(g, 'GAME.state.rivals')).toEqual(before.rivals);
  J(g, `rival427Help('laoguang', 'site')`);
  const again = J(g, `rival427Help('laoguang', 'site', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3700);
  adv(g, 30);
  ev(g, `GAME.state.rivals.brands[0].cash = 4600000;
    GAME.state.rivals.brands[0].storesGZ = 23;`);
  const v = J(g, `rival427View('laoguang')`);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `rival427Act('site', 'laoguang')`);
  const r2 = J(g, `rival427Act('site', 'laoguang', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('RV-20270102-002');
  expect(r2.totalYuan).toBe(2840);
  expect(r2.storesBefore).toBe(23);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `rival427Help('tuichang', 'price')`).ok).toBe(false);
  expect(J(g, `rival427Help('quezheng', 'price')`).ok).toBe(false);
  expect(J(g, `rival427Help('nope', 'price')`).ok).toBe(false);
  expect(J(g, `rival427Help('laoguang', 'bogus')`).ok).toBe(false);
  expect(J(g, `rival427Help('laoguang', 'price', true)`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `rival427Help('laoguang', 'price')`);
  expect(J(g, `rival427Help('laoguang', 'price', true)`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  J(g, `rival427Help('laoguang', 'price')`);
  expect(J(g, `rival427Help('laoguang', 'price', true)`).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.rival427');
  const fake = { ...saved.entries[0], rivalId: 'weixiansheng',
    rivalName: '味先生', docNo: 'RW-20261203-777', seqNo: 777 };
  ev(g, `rival427Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, `rival427View('laoguang')`);
  expect(v.history[0].docNo).toBe('RW-20261203-001');
  expect(v.history.some(e => e.docNo === 'RW-20261203-777')).toBe(false);
  ev(g, 'rival427Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
