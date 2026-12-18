/* twin v4.28 · 境外上市先看清三条路（offshore428.js）：
 * 红筹直持/协议控制/开曼控股三条路照门店数粗算筹备与年年
 * 维护花费、照治理与合同履行派生风险，控制方式真不同，
 * 选哪条都不是免费升级；股权六权分开摆，读现账持股与董
 * 事会，没记的明说暂缺不编；协议控制风险照董事会、监事
 * 会未整改、欠费、创始人持股与协议还没签派生，不掷骰子；
 * 亲手办境外律师架构评估或 VIE 协议合规审查（两步确认、
 * 公司现金 misc 一处出口留单号 OA/OV、两件合算隔三十天、
 * 拒绝零副作用）；一个月回看不归因。 */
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

/* 游戏日 214 = 2026年12月3日。10 家店：律师评估
 * 60000+800*10=68000，协议审查 45000+600*10=51000。
 * 筹备粗算红筹 900000+12000*10=1020000、协议
 * 1300000+16000*10=1460000、开曼 700000+9000*10=790000。
 * 协议风险：底子35+协议还没签15+监事会1件没整改6=56。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'offshore428.js');
  ev(g, `
  GAME.state.money.cash = 5000000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.total = 10;
  GAME.state.stores.list = Array.from({ length: 10 }, function (_, i) {
    return { id: i + 1, name: '行无疆·广州' + (i + 1) + '店',
      city: '广州', zone: '珠江新城', kind: '粤菜',
      mgr: '陈店长', status: '营业中' };
  });
  GAME.state.capital = {
    equityStruct: { founderPct: 78, familyPct: 0, platformPct: 12,
      investorPct: 10, optionPoolPct: 0, employeePct: 0,
      bondholderPct: 0, treasuryPct: 0, esop2Pct: 0,
      regCapitalC: 1000000000, history: [] },
    listed: null, ipo: null
  };
  GAME.state.governance = {
    board: { establishedDay: 100, seats: [
      { id: 'founder', type: 'founder', name: '创始人（你）' },
      { id: 'investor', type: 'investor', name: '早期投资人代表' },
      { id: 'employee', type: 'employee', name: '员工代表' } ] },
    supervisory: { findings: [
      { id: 'gvf-1', kind: 'related', status: 'open' },
      { id: 'gvf-2', kind: 'arrears', status: 'closed' } ] },
    arrears: 0, proposals: [], meetings: [], decisions: [],
    lastDay: 214, seq: 2, log: []
  };
  GAME.state.money.journal = [];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, capital: GAME.state.capital,
  governance: GAME.state.governance,
  chain: (GAME.state.cross && GAME.state.cross.offshore428) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.offshore428)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('三条路真差异只读派生：花费/风险/控制方式不同，六权分开摆，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `offshore428View('vie')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group).toMatchObject({ stores: 10, founderPct: 78,
    listed: false, regCapitalYuan: 10000000 });
  expect(v.archs.map(a => a.key)).toEqual(['redchip', 'vie', 'cayman']);
  const byKey = Object.fromEntries(v.archs.map(a => [a.key, a]));
  expect(byKey.redchip).toMatchObject({ setupYuan: 1020000, annualYuan: 280000 });
  expect(byKey.vie).toMatchObject({ setupYuan: 1460000, annualYuan: 425000 });
  expect(byKey.cayman).toMatchObject({ setupYuan: 790000, annualYuan: 202000 });
  expect(byKey.vie.setupYuan).toBeGreaterThan(byKey.redchip.setupYuan);
  expect(byKey.redchip.setupYuan).toBeGreaterThan(byKey.cayman.setupYuan);
  expect(byKey.vie.riskScore).toBeGreaterThan(byKey.redchip.riskScore);
  expect(byKey.vie.riskScore).toBeGreaterThan(byKey.cayman.riskScore);
  expect(new Set(v.archs.map(a => a.controlWay)).size).toBe(3);
  expect(v.sel.key).toBe('vie');
  expect(v.chain.map(s => s.key)).toEqual(
    ['arch', 'rights', 'control', 'vieRisk', 'cost', 'impact', 'choice', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('不是免费');
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('开曼');
  expect(v.rights.map(r => r.key)).toEqual(
    ['ownership', 'voting', 'board', 'actual', 'economic', 'contract']);
  const rights = Object.fromEntries(v.rights.map(r => [r.key, r]));
  expect(rights.ownership).toMatchObject({ known: true });
  expect(rights.ownership.text).toContain('78%');
  expect(rights.ownership.text).toContain('员工持股平台');
  expect(rights.voting.text).toContain('没记');
  expect(rights.board).toMatchObject({ known: true });
  expect(rights.board.text).toContain('3');
  expect(rights.actual.text).toContain('控股');
  expect(rights.economic.text).toContain('78%');
  expect(rights.contract.known).toBe(false);
  expect(rights.contract.text).toContain('还没签');
  expect(v.vieRisk).toMatchObject({ score: 56, level: '较高' });
  expect(v.vieRisk.factors.reduce((n, f) => n + f.points, 0)).toBe(56);
  expect(v.steps.lawyer).toMatchObject(
    { can: true, baseYuan: 60000, subYuan: 8000, totalYuan: 68000 });
  expect(v.steps.review).toMatchObject(
    { can: true, baseYuan: 45000, subYuan: 6000, totalYuan: 51000 });
  const html = ev(g, 'offshore428CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-off428-act');
  expect(html).toContain('红筹');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('协议风险照治理与持股派生不随机：没董事会、持股不过半，风险真往上走', () => {
  const g = fresh();
  ev(g, `GAME.state.governance = null;
    GAME.state.capital.equityStruct.founderPct = 40;
    GAME.state.capital.equityStruct.investorPct = 48;`);
  const v = J(g, `offshore428View('vie')`);
  /* 底子35+还没签15+没董事会15+持股不过半12=77 */
  expect(v.vieRisk).toMatchObject({ score: 77, level: '高' });
  const rights = Object.fromEntries(v.rights.map(r => [r.key, r]));
  expect(rights.board.known).toBe(false);
  expect(rights.board.text).toContain('暂缺');
  expect(rights.actual.text).toContain('不过半');
  expect(J(g, `offshore428View('vie')`).vieRisk.score).toBe(77);
  expect(hasKey(g)).toBe(false);
});

test('持股账暂缺明说不编：六权摆暂缺，干预办不了零副作用', () => {
  const g = fresh();
  ev(g, 'GAME.state.capital = null;');
  const before = snap(g);
  const v = J(g, 'offshore428View()');
  expect(v.known).toBe(false);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.rights.find(r => r.key === 'ownership').known).toBe(false);
  expect(J(g, `offshore428Help('vie', 'lawyer')`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看不归因', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `offshore428Help('vie', 'lawyer')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(68000);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `offshore428Help('vie', 'lawyer')`);
  const r = J(g, `offshore428Help('vie', 'lawyer', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('OA-20261203-001');
  expect(r.founderPctBefore).toBe(78);
  expect(r.storesBefore).toBe(10);
  expect(r.riskBefore).toBe(56);
  expect(ev(g, 'GAME.state.money.cash')).toBe(5000000 - 68000);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-6800000);
  expect(hit.bizRef).toEqual({ type: 'offshore428', id: 'vie' });
  expect(hit.memo).toContain('境外律师架构评估');
  /* 干预不改持股账与治理账，不等于已经搭好架构 */
  expect(J(g, 'GAME.state.capital')).toEqual(before.capital);
  expect(J(g, 'GAME.state.governance')).toEqual(before.governance);
  J(g, `offshore428Help('redchip', 'review')`);
  const again = J(g, `offshore428Help('redchip', 'review', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(5000000 - 68000);
  adv(g, 30);
  ev(g, `GAME.state.capital.equityStruct.founderPct = 72;
    GAME.state.capital.equityStruct.investorPct = 16;
    GAME.state.governance.supervisory.findings[0].status = 'closed';`);
  const v = J(g, `offshore428View('vie')`);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `offshore428Act('review', 'vie')`);
  const r2 = J(g, `offshore428Act('review', 'vie', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('OV-20270102-002');
  expect(r2.totalYuan).toBe(51000);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `offshore428Help('nope', 'lawyer')`).ok).toBe(false);
  expect(J(g, `offshore428Help('vie', 'bogus')`).ok).toBe(false);
  expect(J(g, `offshore428Help('vie', 'lawyer', true)`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `offshore428Help('vie', 'lawyer')`);
  expect(J(g, `offshore428Help('vie', 'lawyer', true)`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 5000000;');
  expect(snap(g)).toEqual(before);
  J(g, `offshore428Help('vie', 'lawyer')`);
  expect(J(g, `offshore428Help('vie', 'lawyer', true)`).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.offshore428');
  const fake = { ...saved.entries[0], arch: 'cayman',
    archName: '开曼控股', docNo: 'OA-20261203-777', seqNo: 777 };
  ev(g, `offshore428Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, `offshore428View('vie')`);
  expect(v.history[0].docNo).toBe('OA-20261203-001');
  expect(v.history.some(e => e.docNo === 'OA-20261203-777')).toBe(false);
  ev(g, 'offshore428Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
