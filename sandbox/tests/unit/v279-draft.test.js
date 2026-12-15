/* twin v2.79 · 金额草稿记号根治：记号改认存档身份。
 * save.js 给每局一个稳定身份（新开局生成、写入存档
 * payload、读档随档走、同一局后续保存沿用、新开局换
 * 新，只读口 twinSaveIdentity），scfinance 草稿填数带
 * 身份、刷新读档对身份：两份天数/现金/欠款/门店数四
 * 数相同但身份不同的档草稿不串；同一局经营漂移（天
 * 数现金变）没看总览没过日界就刷新草稿仍接回；保存
 * 后保存时刻变了身份不变；旧档无身份字段退化为保存
 * 时刻+槽位分辨，连保存时刻都没有则身份为空、草稿
 * 不接回并明说；新开局草稿清掉。勾选「记住」口径与
 * v2.70 一字不变（v278-draft 覆盖），存档 format 仍
 * 为 1、开局零变化。
 * 加载：sim + twinsave + scfinance + save 库部分（抄
 * save.test，启动尾行不加载，boot 手工调）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8')
  .split('/* v2.5：以下启动尾行')[0];
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|sessionStorage|localStorage|saveId/;

function fakeStorage() {
  const map = new Map();
  return {
    map,
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
  };
}
/* 一次打开页面：新上下文 + 同一份这一页留数（session）
 * 与同一份存档盘（storage），boot 手工调模拟启动读档 */
function page(session, storage) {
  const g = createGame();
  if (session) g.sessionStorage = session;
  load(g, 'sim.js');
  load(g, 'twinsave.js');
  load(g, 'scfinance.js');
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
  if (storage) put(g, '__st', storage);
  return g;
}
const boot = g => J(g, 'twinSaveBoot(__st)');
const identity = g => J(g, 'twinSaveIdentity()');
const draft = g => J(g, 'scfAmountDraftUI()');
const PRESET = { noteAmount: '100000', guaranteeAmount: '200000' };
const MAIN_KEY = 'twin_save_v1';
const payloadOf = storage => JSON.parse(storage.map.get(MAIN_KEY));
const fourNums = p => [p.game.time.day, p.game.money.cash,
  p.game.money.loan, p.game.stores.total];

test('开局零变化：新开局生成身份随档写，草稿预设未勾选不留数', () => {
  const session = fakeStorage();
  const storage = fakeStorage();
  const g = page(session, storage);
  /* 还没读档没开新局时身份为空 */
  expect(identity(g)).toEqual({ saveId: '', savedAt: '', slot: '' });
  const r = boot(g);
  expect(r).toMatchObject({ ok: true, restored: false, seeded: true, format: 1 });
  const id = identity(g);
  expect(id.saveId).toBeTruthy();
  expect(id.slot).toBe('main');
  expect(id.savedAt).toBeTruthy();
  const p = payloadOf(storage);
  expect(p.format).toBe(1);
  expect(p.saveId).toBe(id.saveId);
  expect(p.savedAt).toBe(id.savedAt);
  expect(draft(g)).toEqual(PRESET);
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(session.map.size).toBe(0);
  expect(ev(g, 'scfAmountDraftRememberStatusText()')).not.toContain('没带过来');
  /* 身份只读口给的是副本，改副本不动真身份 */
  ev(g, `twinSaveIdentity().saveId = 'hacked';`);
  expect(identity(g).saveId).toBe(id.saveId);
});

test('四数相同身份不同不串：另一局的档读进来草稿回预设并明说', () => {
  const session = fakeStorage();
  const storageA = fakeStorage();
  const a = page(session, storageA);
  boot(a);
  ev(a, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);
  const idA = identity(a).saveId;

  /* 另一局：同样新开局，四数与 A 一模一样，身份不同 */
  const storageB = fakeStorage();
  const b = page(fakeStorage(), storageB);
  boot(b);
  const idB = identity(b).saveId;
  expect(idB).not.toBe(idA);
  expect(fourNums(payloadOf(storageB))).toEqual(fourNums(payloadOf(storageA)));

  /* 同局刷新先接回，证明草稿本身留得住 */
  const a2 = page(session, storageA);
  expect(boot(a2)).toMatchObject({ ok: true, restored: true });
  expect(identity(a2).saveId).toBe(idA);
  expect(draft(a2)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
  ev(a2, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);

  /* 刷新后先读 B 的档：四数相同也分得清，不串、明说 */
  const b2 = page(session, storageB);
  expect(boot(b2)).toMatchObject({ ok: true, restored: true });
  expect(identity(b2).saveId).toBe(idB);
  expect(draft(b2)).toEqual(PRESET);
  expect(session.map.size).toBe(0);
  const status = ev(b2, 'scfAmountDraftRememberStatusText()');
  expect(status).toContain('不是同一局');
  expect(status).toContain('上一局填的两个数没带过来');
  expect(status).not.toMatch(ARCH_WORDS);
});

test('经营漂移刷新接回：天数现金欠款门店都变了，没看总览没过日界', () => {
  const session = fakeStorage();
  const storage = fakeStorage();
  const a = page(session, storage);
  boot(a);
  ev(a, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);
  const idA = identity(a).saveId;
  /* 接着经营漂移并保存，全程不看总览、不过日界 tick */
  ev(a, `GAME.state.time.day = 219; GAME.state.money.cash = 301234;
    GAME.state.money.loan = 1500000; GAME.state.stores.total = 70;
    twinSaveNow(__st);`);
  expect(identity(a).saveId).toBe(idA);

  const b = page(session, storage);
  expect(boot(b)).toMatchObject({ ok: true, restored: true, savedDay: 219 });
  expect(ev(b, 'GAME.state.money.cash')).toBe(301234);
  expect(identity(b).saveId).toBe(idA);
  expect(draft(b)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
  expect(ev(b, 'scfAmountDraftRememberStatusText()')).not.toContain('没带过来');
});

test('保存后保存时刻变身份不变：主槽与手动槽同一局一个身份', () => {
  const session = fakeStorage();
  const storage = fakeStorage();
  const a = page(session, storage);
  boot(a);
  const idA = identity(a).saveId;
  ev(a, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);

  /* 把档的保存时刻改成一天后（模拟之后又保存过），读
   * 回来身份还是那个，再真保存一次身份仍不变 */
  const p = payloadOf(storage);
  p.savedAt = '2027-06-01T00:00:00.000Z';
  storage.map.set(MAIN_KEY, JSON.stringify(p));
  const b = page(session, storage);
  boot(b);
  expect(identity(b)).toEqual({ saveId: idA,
    savedAt: '2027-06-01T00:00:00.000Z', slot: 'main' });
  expect(draft(b)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
  ev(b, `twinSaveNow(__st);`);
  expect(identity(b).saveId).toBe(idA);
  expect(identity(b).savedAt).not.toBe('2027-06-01T00:00:00.000Z');
  expect(payloadOf(storage).saveId).toBe(idA);

  /* 存进手动槽再从槽读回：身份不变，槽位记清 */
  ev(b, `twinSaveSlotSave(2, __st);`);
  expect(identity(b)).toMatchObject({ saveId: idA, slot: 2 });
  const slotPayload = JSON.parse(storage.map.get('twin_slot_2_v1'));
  expect(slotPayload.saveId).toBe(idA);
  const c = page(fakeStorage(), storage);
  boot(c);
  ev(c, `twinSaveSlotLoad(2, __st);`);
  expect(identity(c)).toMatchObject({ saveId: idA, slot: 2 });
});

test('旧档无身份字段：保存时刻+槽位分辨，首次保存写回后稳定', () => {
  const session = fakeStorage();
  const storage = fakeStorage();
  const seed = page(fakeStorage(), storage);
  boot(seed);
  /* 造一份旧档：删身份字段，保存时刻固定在过去 */
  const old = payloadOf(storage);
  delete old.saveId;
  old.savedAt = '2026-01-01T00:00:00.000Z';
  storage.map.set(MAIN_KEY, JSON.stringify(old));

  const a = page(session, storage);
  expect(boot(a)).toMatchObject({ ok: true, restored: true });
  expect(identity(a)).toEqual({
    saveId: 'legacy:2026-01-01T00:00:00.000Z|main',
    savedAt: '2026-01-01T00:00:00.000Z', slot: 'main' });
  ev(a, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);

  /* 首次保存把退化身份写回 payload，保存时刻变了身份
   * 不变；刷新读回来草稿接回 */
  ev(a, `twinSaveNow(__st);`);
  expect(payloadOf(storage).saveId)
    .toBe('legacy:2026-01-01T00:00:00.000Z|main');
  expect(payloadOf(storage).savedAt).not.toBe('2026-01-01T00:00:00.000Z');
  expect(identity(a).saveId).toBe('legacy:2026-01-01T00:00:00.000Z|main');
  const a2 = page(session, storage);
  boot(a2);
  expect(draft(a2)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
  ev(a2, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);

  /* 另一份旧档四数相同、保存时刻不同：分辨得出，不串 */
  const storageB = fakeStorage();
  const oldB = { ...old, savedAt: '2026-02-02T00:00:00.000Z' };
  storageB.map.set(MAIN_KEY, JSON.stringify(oldB));
  const b = page(session, storageB);
  boot(b);
  expect(identity(b).saveId).toBe('legacy:2026-02-02T00:00:00.000Z|main');
  expect(draft(b)).toEqual(PRESET);
  expect(ev(b, 'scfAmountDraftRememberStatusText()')).toContain('没带过来');

  /* 同一保存时刻、不同槽位：退化身份也不同 */
  const storageC = fakeStorage();
  storageC.map.set(MAIN_KEY, JSON.stringify(old));
  storageC.map.set('twin_slot_1_v1', JSON.stringify(old));
  const c = page(fakeStorage(), storageC);
  boot(c);
  const mainId = identity(c).saveId;
  ev(c, `twinSaveSlotLoad(1, __st);`);
  expect(identity(c).saveId).toBe('legacy:2026-01-01T00:00:00.000Z|1');
  expect(identity(c).saveId).not.toBe(mainId);
});

test('旧档连保存时刻都没有：身份为空，草稿不接回并明说不崩', () => {
  const session = fakeStorage();
  const storage = fakeStorage();
  const seed = page(fakeStorage(), storage);
  boot(seed);
  const old = payloadOf(storage);
  delete old.saveId;
  delete old.savedAt;
  storage.map.set(MAIN_KEY, JSON.stringify(old));

  const a = page(session, storage);
  expect(boot(a)).toMatchObject({ ok: true, restored: true });
  expect(identity(a)).toEqual({ saveId: '', savedAt: '', slot: 'main' });
  ev(a, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);

  const b = page(session, storage);
  expect(() => boot(b)).not.toThrow();
  expect(draft(b)).toEqual(PRESET);
  expect(session.map.size).toBe(0);
  const status = ev(b, 'scfAmountDraftRememberStatusText()');
  expect(status).toContain('没带过来');
  expect(status).not.toMatch(ARCH_WORDS);

  /* 之后真保存一次就生成身份随档写，往后同一局沿用 */
  ev(b, `twinSaveNow(__st);`);
  expect(identity(b).saveId).toBeTruthy();
  expect(payloadOf(storage).saveId).toBe(identity(b).saveId);
});

test('新开局草稿清掉：换新身份，上一局填的数不带进新局', () => {
  const session = fakeStorage();
  const storage = fakeStorage();
  const a = page(session, storage);
  boot(a);
  const idA = identity(a).saveId;
  ev(a, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);
  expect(session.map.size).toBe(1);

  ev(a, `twinSaveBootFresh(__st, 'test new game');`);
  expect(identity(a).saveId).toBeTruthy();
  expect(identity(a).saveId).not.toBe(idA);
  expect(payloadOf(storage).saveId).toBe(identity(a).saveId);
  expect(draft(a)).toEqual(PRESET);
  expect(ev(a, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(session.map.size).toBe(0);
  /* 明说新开局，不提没带过来 */
  expect(ev(a, 'scfAmountDraftRememberStatusText()')).not.toContain('没带过来');

  /* 新局填的数刷新接回（新身份自己的草稿） */
  ev(a, `scfNoteAmountUI('555000'); scfGuaranteeAmountUI('666000');`);
  const b = page(session, storage);
  boot(b);
  expect(draft(b)).toEqual({ noteAmount: '555000', guaranteeAmount: '666000' });
});

test('记号损坏整份清掉不崩：样子坏的草稿回预设', () => {
  for (const tamper of [
    d => { d.mark = 12345; },
    d => { d.mark = 'x'.repeat(500); },
    d => { delete d.mark; },
  ]) {
    const session = fakeStorage();
    const storage = fakeStorage();
    const a = page(session, storage);
    boot(a);
    ev(a, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);
    const key = [...session.map.keys()][0];
    const d = JSON.parse(session.map.get(key));
    tamper(d);
    session.map.set(key, JSON.stringify(d));
    const b = page(session, storage);
    expect(() => boot(b)).not.toThrow();
    expect(draft(b)).toEqual(PRESET);
    expect(session.map.size).toBe(0);
  }
});
