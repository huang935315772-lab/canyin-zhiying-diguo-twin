/* twin v4.52 · 增值税小规模还是一般纳税人（tax452.js）
 * 阶段二税制用工成本第一步：纳税人身份读财务现账
 * （没记明说暂缺不假称）、各店/本月营收流水读
 * rev_store 净额、距年应税销售额 500 万登记线照近
 * 十二个月流水推算（标推算口径）、附加税城建税
 * 7%/5%/1% 按所在地与教育费附加 3%/地方教育附加
 * 2% 以实际缴纳增值税为依据（档位暂缺不选档）、进
 * 项抵扣台账暂缺明说；税率照官方政策（一般 6%、小
 * 规模征收率 3% 阶段性减按 1% 至 2027年12月31日）。
 * 干预二选一（请税务顾问核一遍纳税人身份与登记线/
 * 逐店对细进项发票台账，两步确认、公司现金 misc 一
 * 处出口留单号 TA/TE、隔三十天、拒绝零副作用）；一
 * 个月回看只对照不归因。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。4 家有档案门店（营业中
 * 3 家）。本月营收流水：广州1店进账 ¥60,000、退款冲
 * 减 ¥5,000，上海1店 ¥40,000，另有 ¥10,000 对不上门
 * 店、没分到店，北京1店本月还没记到流水；本月净额
 * ¥105,000。近十二个月另有第 100 天广州1店 ¥4,000,000，
 * 合计 ¥4,105,000，距 500 万登记线推算还差 ¥895,000。
 * 财务现账记一般纳税人，留抵 ¥20,000，待申报增值税单
 * 写明销项 ¥300,000、进项 ¥120,000。现金 ¥600,000。
 * 办事花费照有档案门店数算：请顾问底钱 ¥3,000+每家
 * ¥30×4=¥3,120，对台账底钱 ¥1,500+每家 ¥25×4=¥1,600。 */
function fresh() {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'tax452.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 600000;
  GAME.state.money.journal = [
    { day: 100, acct: 'rev_store', amountC: 400000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 6000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: -500000, memo: '顾客退款冲减',
      bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 4000000, memo: '门店营收',
      bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'rev_store', amountC: 1000000, memo: '门店营收',
      bizRef: { type: 'store', id: 99 } } ];
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中' },
    { id: 3, name: '行无疆·上海1店', city: '上海', status: '营业中' },
    { id: 4, name: '行无疆·北京1店', city: '北京', status: '营业中' },
    { id: 5, name: '行无疆·深圳1店', city: '深圳', status: '装修中' } ];
  SIM = { tax: { taxpayerType: 'general', carryoverCredit: 20000,
    pendingReturns: [ { id: 'VAT-2026-11', kind: 'vat',
      detail: '销项 300,000 − 进项 120,000 + 附加 0' } ] } };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  t452: (GAME.state.cross && GAME.state.cross.tax452) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.tax452)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('身份税率登记线附加税进项照现账与政策摆：推算标口径，暂缺明说，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'tax452View()');
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.taxpayerType).toBe('general');
  expect(v.taxpayerTxt).toBe('一般纳税人');
  expect(v.facts).toMatchObject({ storesListed: 4, storesOpen: 3,
    monthRevYuan: 105000, yearRevYuan: 4105000,
    registerLineYuan: 5000000, distanceYuan: 895000, overLine: false,
    unassignedRevYuan: 10000 });
  const byId = id => v.allRows.find(r => r.id === id);
  expect(byId('1').monthRevYuan).toBe(55000);
  expect(byId('3').monthRevYuan).toBe(40000);
  expect(byId('4').monthRevYuan).toBeNull();
  expect(byId('4').text).toContain('暂缺');
  const chain = k => v.chain.find(c => c.key === k);
  expect(chain('identity').text).toContain('6%');
  expect(chain('identity').text).toContain('征收率 3%');
  expect(chain('identity').text).toContain('减按 1%');
  expect(chain('identity').text).toContain('2027年12月31日');
  expect(chain('line').value).toContain('¥895,000');
  expect(chain('line').text).toContain('推算口径');
  expect(chain('line').text).toContain('推算不等于认定');
  expect(chain('surtax').text).toContain('市区 7%');
  expect(chain('surtax').text).toContain('5%');
  expect(chain('surtax').text).toContain('1%');
  expect(chain('surtax').text).toContain('教育费附加 3%');
  expect(chain('surtax').text).toContain('地方教育附加 2%');
  expect(chain('surtax').text).toContain('实际缴纳的增值税');
  expect(chain('surtax').text).toContain('暂缺');
  expect(chain('input').text).toContain('进项 ¥120,000');
  expect(chain('input').text).toContain('留抵 ¥20,000');
  expect(chain('input').text).toContain('台账还没建起来');
  expect(v.missing.join('')).toContain('没分到店');
  expect(v.missing.join('')).toContain('城建税档位暂缺');
  expect(v.text).toContain('距 ¥5,000,000 登记线还差 ¥895,000');
  expect(v.steps.advisor).toMatchObject(
    { can: true, baseYuan: 3000, subYuan: 120, totalYuan: 3120 });
  expect(v.steps.invoice).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 100, totalYuan: 1600 });
  const html = ev(g, 'tax452CardHTML()');
  expect(html).toContain('增值税：小规模还是一般纳税人');
  expect(html).toContain('一般纳税人');
  expect(html).toContain('暂缺');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-t452-act');
  expect(html).toContain('请税务顾问核一遍纳税人身份与登记线');
  expect(html).toContain('逐店对细进项发票台账');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('身份没记明说暂缺不假称；推算过线与小规模身份照账摆', () => {
  const g = fresh();
  ev(g, 'SIM.tax.taxpayerType = null; SIM.tax.pendingReturns = []; SIM.tax.carryoverCredit = 0;');
  let v = J(g, 'tax452View()');
  expect(v.taxpayerType).toBeNull();
  expect(v.taxpayerTxt).toBe('暂缺');
  expect(v.chain[0].text).toContain('不假称身份');
  expect(v.missing.join('')).toContain('纳税人身份暂缺');
  expect(v.facts.input.known).toBe(false);
  expect(v.facts.input.text).toContain('暂缺');
  ev(g, `SIM.tax.taxpayerType = 'small';
  GAME.state.money.journal.push({ day: 150, acct: 'rev_store',
    amountC: 100000000, memo: '门店营收', bizRef: { type: 'store', id: 1 } });`);
  v = J(g, 'tax452View()');
  expect(v.taxpayerTxt).toBe('小规模纳税人');
  expect(v.facts.yearRevYuan).toBe(5105000);
  expect(v.facts.overLine).toBe(true);
  expect(v.facts.distanceYuan).toBe(-105000);
  expect(v.chain[1].value).toContain('已过线');
  expect(v.chain[3].text).toContain('进项本来就不抵扣');
});

test('账暂缺明说：流水与名单不在场，干预不花钱', () => {
  const g = fresh();
  ev(g, `
  GAME.state.money.cash = 'x';
  GAME.state.money.journal = null;
  GAME.state.stores.list = null;
  SIM = null;`);
  const before = snap(g);
  const v = J(g, 'tax452View()');
  expect(v.taxpayerTxt).toBe('暂缺');
  expect(v.facts.monthRevYuan).toBeNull();
  expect(v.facts.yearRevYuan).toBeNull();
  expect(v.facts.distanceYuan).toBeNull();
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.advisor.can).toBe(false);
  expect(v.steps.invoice.can).toBe(false);
  expect(J(g, `tax452Help('advisor')`).ok).toBe(false);
  expect(J(g, `tax452Help('invoice', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('干预二选一：先问、变价拒绝、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `tax452Help('advisor', true)`).ok).toBe(false); /* 没先问 */
  const ask = J(g, `tax452Help('advisor')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(3120);
  expect(ask.msg).toContain('登记线');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 599999;');
  const drift = J(g, `tax452Help('advisor', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(599999);
  ev(g, 'GAME.state.money.cash = 600000;');
  J(g, `tax452Help('advisor')`);
  const r = J(g, `tax452Help('advisor', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('TA-20261203-001');
  expect(r.taxpayerBefore).toBe('general');
  expect(r.monthRevBefore).toBe(105000);
  expect(r.yearRevBefore).toBe(4105000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(600000 - 3120);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-312000);
  expect(hit.bizRef).toEqual({ type: 'tax452', id: 'hq' });
  expect(hit.memo).toContain('请税务顾问核一遍纳税人身份与登记线');
  expect(hit.memo).toContain('身份一般纳税人');
  const again = J(g, `tax452Help('invoice')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `tax452Help('advisor', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(600000 - 3120);
  adv(g, 30);
  const v = J(g, 'tax452View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `tax452Act('invoice')`);
  const r2 = J(g, `tax452Act('invoice', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('TE-20270102-002');
  expect(r2.totalYuan).toBe(1600);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，已退回不复活，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `tax452Help('bogus')`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `tax452Help('advisor')`);
  expect(J(g, `tax452Help('advisor', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 600000;');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  J(g2, `tax452Help('advisor')`);
  const r = J(g2, `tax452Help('advisor', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.tax452');
  const fake = { ...saved.entries[0], docNo: 'TA-20261203-777', seqNo: 777 };
  ev(g2, `tax452Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g2, 'tax452View()');
  expect(v.history[0].docNo).toBe('TA-20261203-001');
  expect(v.history.some(e => e.docNo === 'TA-20261203-777')).toBe(false);
  ev(g2, `tax452Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'tax452View()').history[0].docNo).toBe('TA-20261203-001');
  expect(J(g2, `tax452Help('invoice')`).msg).toContain('2027年1月2日');
  ev(g2, `GAME.state.money.journal.push({ day: 214, acct: 'misc',
    amountC: 312000, memo: '办事费退回（单号 TA-20261203-001）',
    bizRef: { type: 'tax452', id: 'hq' } });`);
  ev(g2, `tax452Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'tax452View()').history.length).toBe(0);
  ev(g2, 'tax452Restore(undefined)');
  expect(hasKey(g2)).toBe(false);
});
