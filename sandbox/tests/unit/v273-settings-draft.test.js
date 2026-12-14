/* twin v2.73 界面组：设置页草稿可改。
 * 设置页「票据与担保金额」卡直接可改票面/担保金额与勾选
 * 「记住我填的数」，与票据担保页同一份草稿双向一致（改一处
 * 另一处跟上）；非法输入逐样明说拒绝、零副作用、填错原样
 * 保留；不勾选刷新回预设、勾选随账保存（v2.70 口径）；
 * 改数不触发开票/担保本身。默认开局零变化、旧档可读。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) =>
  runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法/;

function game() {
  const g = createGame();
  load(g, 'scfinance.js');
  load(g, 'suite.js');
  return g;
}
function settingsCard(g) {
  ev(g, `globalThis.__setB = { innerHTML: '',
    querySelectorAll: function () { return []; } };
    secSettings(globalThis.__setB);`);
  const html = ev(g, 'globalThis.__setB.innerHTML');
  const at = html.indexOf('<h4>票据与担保金额</h4>');
  expect(at, '设置页应摆出「票据与担保金额」卡').toBeGreaterThan(-1);
  return html.slice(html.lastIndexOf('<div class="miniCard', at));
}
/* 两页的框/预览/勾选/状态话都摆在界面上时的假界面 */
function fakeDom(g, init = {}) {
  const els = {
    scfNoteAmount: { value: '100000' },
    scfGuaranteeAmount: { value: '200000' },
    suiteScfNoteAmount: { value: '100000' },
    suiteScfGuaranteeAmount: { value: '200000' },
    scfNotePreview: { textContent: '' },
    scfGuaranteePreview: { textContent: '' },
    suiteScfNotePreview: { textContent: '' },
    suiteScfGuaranteePreview: { textContent: '' },
    scfRememberAmountDraft: { checked: false },
    suiteScfRememberAmountDraft: { checked: false },
    scfRememberAmountDraftStatus: { textContent: '' },
    suiteScfRememberAmountDraftStatus: { textContent: '' },
    ...init,
  };
  g.__els = els;
  ev(g, `document = { getElementById: function (id) {
    return globalThis.__els[id] || null; } };`);
  return els;
}
const snapshot = g => ev(g, `JSON.stringify({
  state: GAME.state, draft: scfAmountDraftUI(),
  remember: scfAmountDraftRememberUI() })`);

test('设置页卡可改：默认预设数未勾选，摆卡零落键零变化、文案干净', () => {
  const g = game();
  const before = snapshot(g);
  const card = settingsCard(g);
  expect(card).not.toMatch(ARCH_WORDS);
  expect(card).toContain('id="suiteScfNoteAmount"');
  expect(card).toContain('value="100000"');
  expect(card).toContain('oninput="scfNoteAmountUI(this.value)"');
  expect(card).toContain('id="suiteScfGuaranteeAmount"');
  expect(card).toContain('value="200000"');
  expect(card).toContain('oninput="scfGuaranteeAmountUI(this.value)"');
  expect(card).toContain('id="suiteScfRememberAmountDraft" type="checkbox"');
  expect(card).not.toContain('id="suiteScfRememberAmountDraft" type="checkbox" checked');
  expect(card).toContain('onchange="scfSetAmountDraftRememberUI(this.checked,true)"');
  expect(card).toContain('记住我填的数');
  expect(card).toContain('眼下未记住');
  expect(card).toContain('刷新或读档后回到 ¥100,000 和 ¥200,000');
  expect(card).toContain('只改填的数，不会开票，也不会替加盟店担保。');
  expect(card).not.toContain('这里只能看');
  /* 连摆两次也不动草稿、不落键、不动现金 */
  settingsCard(g);
  expect(snapshot(g)).toBe(before);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(265700);
});

test('双向一致：设置页改数票据担保页跟上，那一页改数设置页跟上', () => {
  const g = game();
  const els = fakeDom(g);
  /* 设置页填数（走卡上 oninput 同一个入口） */
  els.suiteScfNoteAmount.value = '345678';
  ev(g, `scfNoteAmountUI(globalThis.__els.suiteScfNoteAmount.value)`);
  els.suiteScfGuaranteeAmount.value = '765432';
  ev(g, `scfGuaranteeAmountUI(globalThis.__els.suiteScfGuaranteeAmount.value)`);
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  expect(els.scfNoteAmount.value).toBe('345678');
  expect(els.scfGuaranteeAmount.value).toBe('765432');
  expect(els.scfNotePreview.textContent).toContain('¥345,678');
  expect(els.suiteScfNotePreview.textContent).toBe(els.scfNotePreview.textContent);
  expect(els.suiteScfGuaranteePreview.textContent)
    .toBe(els.scfGuaranteePreview.textContent);
  /* 票据担保页重摆与设置页重摆都摆新数（那一页要有供应商与
   * 加盟店名单才摆金额框） */
  ev(g, `GAME.state.kitchen = { suppliers: [{ name: '白云肉联食品' }] };
    GAME.state.franchise = { stores: [{ name: '加盟一店' }] };`);
  expect(ev(g, 'scfinanceHTML()')).toContain('value="345678"');
  expect(ev(g, 'scfinanceHTML()')).toContain('value="765432"');
  expect(settingsCard(g)).toContain('value="345678"');
  expect(settingsCard(g)).toContain('value="765432"');

  /* 反过来：票据担保页改数，设置页的框与预览跟上 */
  els.scfNoteAmount.value = '111111';
  ev(g, `scfNoteAmountUI(globalThis.__els.scfNoteAmount.value)`);
  els.scfGuaranteeAmount.value = '222222';
  ev(g, `scfGuaranteeAmountUI(globalThis.__els.scfGuaranteeAmount.value)`);
  expect(els.suiteScfNoteAmount.value).toBe('111111');
  expect(els.suiteScfGuaranteeAmount.value).toBe('222222');
  expect(els.suiteScfNotePreview.textContent).toContain('¥111,111');
  expect(settingsCard(g)).toContain('value="111111"');
  /* 改数不开票、不担保、不动现金、没勾不落键 */
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(265700);
});

test('设置页勾选记住：两页勾选与状态话同进退，取消后数留着、已存清掉', () => {
  const g = game();
  const els = fakeDom(g);
  /* 框里有还没触发联动的数，在设置页勾上以设置页框里为准 */
  els.suiteScfNoteAmount.value = '345678';
  els.suiteScfGuaranteeAmount.value = '765432';
  ev(g, 'scfSetAmountDraftRememberUI(true, true)');
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(true);
  expect(J(g, 'GAME.state.scfinance.amountDraft'))
    .toEqual({ remember: true, noteAmount: '345678', guaranteeAmount: '765432' });
  expect(els.scfNoteAmount.value).toBe('345678');
  expect(els.scfGuaranteeAmount.value).toBe('765432');
  expect(els.scfRememberAmountDraft.checked).toBe(true);
  expect(els.suiteScfRememberAmountDraft.checked).toBe(true);
  expect(els.suiteScfRememberAmountDraftStatus.textContent).toContain('眼下已记住');
  expect(els.scfRememberAmountDraftStatus.textContent)
    .toBe(els.suiteScfRememberAmountDraftStatus.textContent);
  const card = settingsCard(g);
  expect(card).toContain('id="suiteScfRememberAmountDraft" type="checkbox" checked');
  expect(card).toContain('眼下已记住');
  /* 只记住草稿：没开票、没担保、没记录、现金不动 */
  expect(J(g, `({ notes: GAME.state.scfinance.notes,
    guarantees: GAME.state.scfinance.guarantees,
    log: GAME.state.scfinance.log, seq: GAME.state.scfinance.seq })`))
    .toEqual({ notes: [], guarantees: [], log: [], seq: 0 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(265700);

  /* 勾着时在设置页改数，已存的那份同步更新 */
  els.suiteScfNoteAmount.value = '400000';
  ev(g, `scfNoteAmountUI(globalThis.__els.suiteScfNoteAmount.value)`);
  expect(J(g, 'GAME.state.scfinance.amountDraft'))
    .toEqual({ remember: true, noteAmount: '400000', guaranteeAmount: '765432' });
  expect(els.scfNoteAmount.value).toBe('400000');

  /* 在设置页取消勾选：已存清掉、整键回到没动过，框里的数先留着 */
  ev(g, 'scfSetAmountDraftRememberUI(false, true)');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '400000', guaranteeAmount: '765432' });
  expect(els.scfRememberAmountDraft.checked).toBe(false);
  expect(els.suiteScfRememberAmountDraft.checked).toBe(false);
  expect(els.suiteScfRememberAmountDraftStatus.textContent).toContain('眼下未记住');
  expect(settingsCard(g)).toContain('value="400000"');
});

test('非法输入逐样明说拒绝：零副作用、填错原样保留在两页框里', () => {
  const cases = [
    /* [入口, 填的数, 应明说的话] */
    ['scfNoteAmountUI', '', '你填的不是数字'],
    ['scfNoteAmountUI', 'abc', '你填的不是数字'],
    ['scfNoteAmountUI', '0', '票面金额不能是 ¥0 或负数'],
    ['scfNoteAmountUI', '-5', '票面金额不能是 ¥0 或负数'],
    ['scfNoteAmountUI', '9999', '票面金额太小了，至少 ¥10,000'],
    ['scfNoteAmountUI', '2000001', '票面金额最高 ¥2,000,000'],
    ['scfGuaranteeAmountUI', '', '你填的不是数字'],
    ['scfGuaranteeAmountUI', 'xyz', '你填的不是数字'],
    ['scfGuaranteeAmountUI', '0', '担保金额不能是 ¥0 或负数'],
    ['scfGuaranteeAmountUI', '-1', '担保金额不能是 ¥0 或负数'],
    ['scfGuaranteeAmountUI', '49999', '担保金额太小了，至少 ¥50,000'],
    ['scfGuaranteeAmountUI', '3000001', '担保金额最高 ¥3,000,000'],
  ];
  for (const [fn, raw, phrase] of cases) {
    const g = game();
    const els = fakeDom(g);
    const stateBefore = ev(g, 'JSON.stringify(GAME.state)');
    const p = J(g, `${fn}(${JSON.stringify(raw)})`);
    expect(p.ok, `${fn}(${raw}) 应拒绝`).toBe(false);
    expect(p.reason).toContain(phrase);
    expect(p.reason).toContain('什么都没动');
    /* 零副作用：整局状态不变、不落键、现金不动 */
    expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(stateBefore);
    expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
    /* 填错原样保留：草稿、两页的框、设置页重摆都还是这个数 */
    const isNote = fn === 'scfNoteAmountUI';
    expect(J(g, 'scfAmountDraftUI()')[isNote ? 'noteAmount' : 'guaranteeAmount'])
      .toBe(raw);
    expect(els[isNote ? 'suiteScfNoteAmount' : 'suiteScfGuaranteeAmount'].value)
      .toBe(raw);
    expect(els[isNote ? 'scfNoteAmount' : 'scfGuaranteeAmount'].value).toBe(raw);
    expect(els[isNote ? 'suiteScfNotePreview' : 'suiteScfGuaranteePreview'].textContent)
      .toContain(phrase);
    expect(settingsCard(g)).toContain(`value="${raw}"`);
    expect(settingsCard(g)).toContain(phrase);
  }
});

test('记住口径与 v2.70 一致：不勾刷新回预设，勾选随账保存含填错的数', () => {
  /* 不勾：在设置页改数后刷新/读档（无已存草稿）回预设数且不勾 */
  const g = game();
  const els = fakeDom(g);
  els.suiteScfNoteAmount.value = '345678';
  ev(g, `scfNoteAmountUI(globalThis.__els.suiteScfNoteAmount.value)`);
  expect(ev(g, 'scfinanceRestore()')).toBe(false); /* 没这个键不落键 */
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(els.suiteScfNoteAmount.value).toBe('100000');
  expect(els.scfNoteAmount.value).toBe('100000');
  expect(settingsCard(g)).toContain('value="100000"');

  /* 勾选：填错的数也原样随账保存，往返读档后设置页原样摆回 */
  const g1 = game();
  fakeDom(g1);
  ev(g1, `scfNoteAmountUI('abc'); scfGuaranteeAmountUI('765432');
    scfSetAmountDraftRememberUI(true, true);`);
  const saved = ev(g1, 'JSON.stringify(GAME.state.scfinance)');
  const g2 = game();
  const els2 = fakeDom(g2);
  ev(g2, `GAME.state.scfinance = JSON.parse(${JSON.stringify(saved)});`);
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  expect(J(g2, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: 'abc', guaranteeAmount: '765432' });
  expect(ev(g2, 'scfAmountDraftRememberUI()')).toBe(true);
  expect(els2.suiteScfNoteAmount.value).toBe('abc');
  expect(els2.scfNoteAmount.value).toBe('abc');
  expect(els2.suiteScfRememberAmountDraft.checked).toBe(true);
  expect(els2.suiteScfNotePreview.textContent).toContain('你填的不是数字');
  const card2 = settingsCard(g2);
  expect(card2).toContain('value="abc"');
  expect(card2).toContain('value="765432"');
  expect(card2).toContain('眼下已记住');
});

test('旧档没记草稿照常读、设置页回预设未勾；那一页不在场时明说暂无', () => {
  const g = game();
  ev(g, `GAME.state.scfinance = { notes: [], guarantees: [], trust: null,
    log: [], lastDay: 214, lastTickDay: 214, seq: 0 };`);
  expect(ev(g, 'scfinanceRestore()')).toBe(true);
  const card = settingsCard(g);
  expect(card).toContain('value="100000"');
  expect(card).toContain('value="200000"');
  expect(card).toContain('眼下未记住');
  expect(card).not.toContain('type="checkbox" checked');

  const g0 = createGame();
  load(g0, 'suite.js'); /* 不加载 scfinance：草稿不在场 */
  const card0 = settingsCard(g0);
  expect(card0).toContain('票据与担保的金额眼下暂无，等那一页摆出来再看。');
  expect(card0).not.toContain('<input');
  expect(card0).not.toMatch(ARCH_WORDS);
});
