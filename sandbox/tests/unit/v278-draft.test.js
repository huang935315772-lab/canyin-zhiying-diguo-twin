/* twin v2.78 · 票据/担保金额草稿刷新与读档区分：
 * 没勾「记住我填的数」的草稿留进这一页时带上填数时那
 * 一局的记号。刷新后读档第一声先对记号：对得上是接着
 * 玩同一局，草稿接回来；对不上（刷新后先读另一份无草
 * 稿存档，v2.77 深查复现的 777000/888000 串档）不接
 * 回、回预设数并明说没带过来；记号缺失/损坏回预设不
 * 崩。勾选记住口径与 v2.70 一字不变。存档 format 1、
 * 开局零变化。加载同 v276。
 * v2.79 记号口径更新：记号改认 save.js 的存档身份（每
 * 局稳定身份），不再认天数/现金/欠款/门店数四数。本
 * 文件不加载 save.js，用桩身份口模拟：默认同一局
 * game-a，otherSave 换成另一局 game-b；只差现金/天数
 * 的经营漂移同局接回（v2.78 时算另一局，断言随口径
 * 翻转）。身份本身的生成/随档/旧档退化见 v279-draft。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|sessionStorage|localStorage/;

function fakeSession() {
  const map = new Map();
  return {
    map,
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
  };
}
function scfGame(session) {
  const g = createGame();
  if (session) g.sessionStorage = session;
  /* v2.79 桩 save.js 身份只读口：默认眼下是同一局 game-a，
   * 换档时 otherSave 改成 game-b（真身份生成见 v279）。 */
  g.__identityId = 'game-a';
  g.twinSaveIdentity = () => ({ saveId: g.__identityId,
    savedAt: '2026-12-14T00:00:00.000Z', slot: 'main' });
  load(g, 'scfinance.js');
  return g;
}
const draft = g => J(g, 'scfAmountDraftUI()');
const PRESET = { noteAmount: '100000', guaranteeAmount: '200000' };
function injectScf(g, extra = {}) {
  const s = { notes: [], guarantees: [], trust: null, log: [],
    lastDay: 214, lastTickDay: 214, seq: 0, ...extra };
  ev(g, `GAME.state.scfinance = ${JSON.stringify(s)};`);
  return s;
}
/* 另一份存档的样子：身份是另一局，天数、现金也都不同 */
function otherSave(g) {
  g.__identityId = 'game-b';
  ev(g, `GAME.state.time.day = 300; GAME.state.money.cash = 987654;
    GAME.state.money.loan = 1200000; GAME.state.stores.total = 75;`);
}

test('开局零变化：预设数未勾选，看总览不落键不留草稿不提没带过来', () => {
  const session = fakeSession();
  const g = scfGame(session);
  const before = ev(g, 'JSON.stringify(GAME.state)');
  const ov = J(g, 'scfinanceOverview()');
  expect(ov).toMatchObject({ noteAmountDraft: '100000',
    guaranteeAmountDraft: '200000', amountDraftRemember: false,
    amountDraftDropped: false });
  expect(ov.amountDraftStatusText).toContain('眼下未记住');
  expect(ov.amountDraftStatusText).not.toContain('没带过来');
  expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(session.map.size).toBe(0);
});

test('同局刷新接回：记号对得上还是填的数，填错原样', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);
  expect(ev(g1, 'GAME.state.scfinance')).toBeUndefined();
  expect(session.map.size).toBe(1);

  /* 刷新续玩同一局：身份与填数时一样，存档有票据账没记草稿 */
  const g2 = scfGame(session);
  injectScf(g2, { seq: 3 });
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  expect(draft(g2)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
  expect(ev(g2, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(J(g2, 'scfinanceOverview()').amountDraftDropped).toBe(false);
  expect(ev(g2, 'scfAmountDraftRememberStatusText()')).not.toContain('没带过来');

  /* 存档没有票据账时重置第一声同样接回，仍不落键 */
  const g3 = scfGame(session);
  expect(J(g3, 'scfResetAmountDraftUI()'))
    .toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
  expect(ev(g3, 'GAME.state.scfinance')).toBeUndefined();

  /* 填错的数同局刷新也原样接回，预览继续明说 */
  const session2 = fakeSession();
  const g4 = scfGame(session2);
  ev(g4, `scfNoteAmountUI('abc'); scfGuaranteeAmountUI('-5');`);
  const g5 = scfGame(session2);
  injectScf(g5);
  ev(g5, 'scfinanceRestore()');
  expect(draft(g5)).toEqual({ noteAmount: 'abc', guaranteeAmount: '-5' });
});

test('换档不接回：刷新后先读另一份无草稿存档，回预设并明说', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);

  /* v2.77 复现路子：刷新后第一声读另一份存档（有票据账、
   * 没记草稿，天数现金都不同），上一局的数不许串进来 */
  const g2 = scfGame(session);
  otherSave(g2);
  injectScf(g2, { seq: 9, lastDay: 300, lastTickDay: 300 });
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  expect(draft(g2)).toEqual(PRESET);
  expect(ev(g2, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(session.map.size).toBe(0);
  const ov = J(g2, 'scfinanceOverview()');
  expect(ov.amountDraftDropped).toBe(true);
  expect(ov.amountDraftStatusText).toContain('不是同一局');
  expect(ov.amountDraftStatusText).toContain('上一局填的两个数没带过来');
  expect(ov.amountDraftStatusText).toContain('已回到 ¥100,000 和 ¥200,000');
  expect(ov.amountDraftStatusText).not.toMatch(ARCH_WORDS);
  const html = ev(g2, 'scfinanceHTML()');
  expect(html).toContain('没带过来');
  expect(html).not.toMatch(ARCH_WORDS);
  /* 这本账本身与现金不动 */
  expect(ev(g2, 'GAME.state.scfinance.seq')).toBe(9);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(987654);

  /* 之后再刷新也不复活上一局的数 */
  const g3 = scfGame(session);
  otherSave(g3);
  injectScf(g3, { seq: 9, lastDay: 300, lastTickDay: 300 });
  ev(g3, 'scfinanceRestore()');
  expect(draft(g3)).toEqual(PRESET);

  /* 老板按眼下这局重新填数后，那句明说就收起 */
  ev(g2, `scfNoteAmountUI('123456');`);
  expect(ev(g2, 'scfAmountDraftRememberStatusText()')).not.toContain('没带过来');
  expect(draft(g2).noteAmount).toBe('123456');
});

test('换档不接回：另一份存档没有票据账，重置第一声也回预设并明说', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);

  const g2 = scfGame(session);
  otherSave(g2);
  expect(J(g2, 'scfResetAmountDraftUI()')).toEqual(PRESET);
  expect(ev(g2, 'GAME.state.scfinance')).toBeUndefined();
  expect(session.map.size).toBe(0);
  expect(ev(g2, 'scfAmountDraftRememberStatusText()')).toContain('没带过来');

  /* v2.79 口径翻转：只差现金、或只差天数是同一局经营漂
   * 移，身份对得上就接回（v2.78 四数记号时算另一局） */
  for (const tweak of ['GAME.state.money.cash = 265701;',
                       'GAME.state.time.day = 215;']) {
    const s2 = fakeSession();
    const a = scfGame(s2);
    ev(a, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);
    const b = scfGame(s2);
    ev(b, tweak);
    injectScf(b);
    ev(b, 'scfinanceRestore()');
    expect(draft(b)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
    expect(ev(b, 'scfAmountDraftRememberStatusText()')).not.toContain('没带过来');
  }
});

test('记号缺失损坏回预设不崩：没记号、记号样子坏、记号对不上', () => {
  const cases = [
    d => { delete d.mark; },          /* 旧版留下的草稿没记号 */
    d => { d.mark = ''; },
    d => { d.mark = 12345; },
    d => { d.mark = 'x'.repeat(500); },
    d => { d.mark = '1|2|3|4'; },     /* 记号与眼下这局对不上 */
  ];
  for (const tamper of cases) {
    const session = fakeSession();
    const g1 = scfGame(session);
    ev(g1, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);
    const key = [...session.map.keys()][0];
    const d = JSON.parse(session.map.get(key));
    tamper(d);
    session.map.set(key, JSON.stringify(d));
    const g2 = scfGame(session);
    injectScf(g2);
    expect(() => ev(g2, 'scfinanceRestore()')).not.toThrow();
    expect(draft(g2)).toEqual(PRESET);
    expect(session.map.size).toBe(0);
  }
  /* 没记号与对不上要明说没带过来（分不清是不是同一局） */
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('777000');`);
  const key = [...session.map.keys()][0];
  const d = JSON.parse(session.map.get(key));
  delete d.mark;
  session.map.set(key, JSON.stringify(d));
  const g2 = scfGame(session);
  injectScf(g2);
  ev(g2, 'scfinanceRestore()');
  expect(ev(g2, 'scfAmountDraftRememberStatusText()')).toContain('没带过来');
});

test('经营中漂移仍接回：天数现金变了看总览/过日界后刷新还是填的数', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');`);
  /* 接着经营：过了一天、现金也变了，看一眼总览记号跟上 */
  ev(g1, `GAME.state.time.day = 215; GAME.state.money.cash = 301234;
    scfinanceOverview();`);
  const g2 = scfGame(session);
  ev(g2, `GAME.state.time.day = 215; GAME.state.money.cash = 301234;`);
  injectScf(g2, { lastDay: 215, lastTickDay: 215 });
  ev(g2, 'scfinanceRestore()');
  expect(draft(g2)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });

  /* 过日界同样跟上（没开过票据账也跟，草稿不落键） */
  const session2 = fakeSession();
  const g3 = scfGame(session2);
  ev(g3, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');
    GAME.state.time.day = 216; GAME.state.money.cash = 290000;
    scfinanceV254Tick(216);`);
  expect(ev(g3, 'GAME.state.scfinance')).toBeUndefined();
  const g4 = scfGame(session2);
  ev(g4, `GAME.state.time.day = 216; GAME.state.money.cash = 290000;`);
  ev(g4, 'scfinanceRestore()');
  expect(draft(g4)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
});

test('记住不受影响：勾选随账保存，换档读记下的数，取消后按身份分辨', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('777000'); scfGuaranteeAmountUI('888000');
    scfSetAmountDraftRememberUI(true);`);
  expect(J(g1, 'GAME.state.scfinance.amountDraft')).toEqual({
    remember: true, noteAmount: '777000', guaranteeAmount: '888000' });
  expect(session.map.size).toBe(0);
  const saved = ev(g1, 'JSON.stringify(GAME.state.scfinance)');

  /* 关掉再打开、读的是另一局的档：记下的数照常恢复 */
  const g2 = scfGame(fakeSession());
  otherSave(g2);
  ev(g2, `GAME.state.scfinance = ${saved}; scfinanceRestore();`);
  expect(draft(g2)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
  expect(ev(g2, 'scfAmountDraftRememberUI()')).toBe(true);
  expect(J(g2, 'scfinanceOverview()').amountDraftDropped).toBe(false);

  /* 取消勾选转回这一页留着并带上眼下这局身份：同局刷新
   * 接回，刷新后读另一份档不接回并明说 */
  const session2 = fakeSession();
  const g3 = scfGame(session2);
  ev(g3, `GAME.state.scfinance = ${saved}; scfinanceRestore();
    scfSetAmountDraftRememberUI(false);`);
  expect(ev(g3, 'GAME.state.scfinance')).toBeUndefined();
  const g4 = scfGame(session2);
  ev(g4, 'scfinanceRestore()');
  expect(draft(g4)).toEqual({ noteAmount: '777000', guaranteeAmount: '888000' });
  expect(ev(g4, 'scfAmountDraftRememberUI()')).toBe(false);

  const session3 = fakeSession();
  const g5 = scfGame(session3);
  ev(g5, `GAME.state.scfinance = ${saved}; scfinanceRestore();
    scfSetAmountDraftRememberUI(false);`);
  const g6 = scfGame(session3);
  otherSave(g6);
  injectScf(g6, { seq: 9, lastDay: 300, lastTickDay: 300 });
  ev(g6, 'scfinanceRestore()');
  expect(draft(g6)).toEqual(PRESET);
  expect(ev(g6, 'scfAmountDraftRememberStatusText()')).toContain('没带过来');
});
