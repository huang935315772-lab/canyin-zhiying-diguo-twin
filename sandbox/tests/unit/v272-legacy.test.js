/* twin v2.72 开发组 遗留收尾（测试/界面组第 4 项）：
 * 一、自检清单更新流程文档化：TESTING.md 写清 AUDIT_KNOWN_UPDATE=1
 * 何时可用、新增项 why 必填、已消失旧登记怎么处理、复跑与人工
 * 复核步骤，且明说不许靠登记/自动生成吞问题（本文件静态守文档
 * 在位，清单对账本身由 v271-audit 巡检）。
 * 二、金额草稿状态进设置页：suite.js secSettings 末尾摆一张
 * 「票据与担保金额」卡——记住/未记住、票面与担保眼下填的数
 * （填错原样摆）。v2.73 起这张卡直接可改（双向一致与非法
 * 拒绝细测在 v273-settings-draft），摆卡本身不改草稿、不落
 * 键、不动现金。存档 format 仍为 1、旧档可读、默认开局零
 * 变化。 */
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

/* 设置页整页渲染，截出本项新卡（旧卡文案是归档快照原样，
 * 本项只对新卡逐行负责：标题、状态行、金额行、空态、说明）。 */
function settingsCard(g) {
  ev(g, `globalThis.__setB = { innerHTML: '',
    querySelectorAll: function () { return []; } };
    secSettings(globalThis.__setB);`);
  const html = ev(g, 'globalThis.__setB.innerHTML');
  const at = html.indexOf('<h4>票据与担保金额</h4>');
  expect(at, '设置页应摆出「票据与担保金额」卡').toBeGreaterThan(-1);
  return html.slice(html.lastIndexOf('<div class="miniCard', at));
}
function expectEditableCard(card) {
  expect(card).not.toMatch(ARCH_WORDS);
  expect(card).toContain('id="suiteScfNoteAmount"');
  expect(card).toContain('id="suiteScfGuaranteeAmount"');
  expect(card).toContain('id="suiteScfRememberAmountDraft" type="checkbox"');
  expect(card).not.toContain('这里只能看');
}
function scfSettingsGame() {
  const g = createGame();
  load(g, 'scfinance.js');
  load(g, 'suite.js');
  return g;
}
const snapshot = g => ev(g, `JSON.stringify({
  state: GAME.state, draft: scfAmountDraftUI(),
  remember: scfAmountDraftRememberUI() })`);

test('自检清单流程文档在位：自动生成时机、why 必填、旧登记处理、复跑复核齐全', () => {
  const doc = fs.readFileSync(path.join(SB, 'TESTING.md'), 'utf8');
  expect(doc).toContain('audit-known-list.json');
  expect(doc).toContain(
    'AUDIT_KNOWN_UPDATE=1 npx vitest run tests/unit/v271-audit.test.js -t 已知清单对账');
  /* 何时可用与何时不许用 */
  expect(doc).toContain('已经逐项看过普通巡检的红');
  expect(doc).toContain('巡检一红就先跑它');
  expect(doc).toContain('放在 CI、test-all 或任何自动流程里常开');
  /* 新增先修源码、why 必填三件事 */
  expect(doc).toContain('「新增未登记」');
  expect(doc).toContain('先修源码');
  expect(doc).toContain('why 必填');
  expect(doc).toContain('为什么容忍它');
  expect(doc).toContain('什么时候删');
  /* 已消失旧登记：核实真修好、改名藏匿要重新登记、过期项删掉 */
  expect(doc).toContain('「已消失旧登记」');
  expect(doc).toContain('改名/搬家藏了起来');
  expect(doc).toContain('不要留着充数');
  /* 复跑与人工复核，且不能鼓励吞问题 */
  expect(doc).toContain('git diff tests/unit/audit-known-list.json');
  expect(doc).toContain('不带环境变量复跑');
  expect(doc).toContain('让巡检保持红并上报，而不是登记吞掉');
  expect(doc).toContain('普通巡检**绝不写文件**');
});

test('设置页默认明示未记住与预设数，摆卡零落键零变化', () => {
  const g = scfSettingsGame();
  const before = snapshot(g);
  const card = settingsCard(g);
  expect(card).toContain('记住我填的数');
  expect(card).toContain('眼下未记住');
  expect(card).not.toContain('眼下已记住');
  expect(card).toContain('value="100000"');
  expect(card).toContain('value="200000"');
  expect(card).toContain('刷新或读档后回到 ¥100,000 和 ¥200,000');
  expectEditableCard(card);
  /* 连摆两次也不动草稿、不落键、不动现金，默认开局样子照旧 */
  settingsCard(g);
  expect(snapshot(g)).toBe(before);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(265700);
});

test('填了数没勾记住：设置页摆眼下两数仍明示未记住，不误改草稿', () => {
  const g = scfSettingsGame();
  ev(g, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');`);
  const before = snapshot(g);
  const card = settingsCard(g);
  expect(card).toContain('眼下未记住');
  expect(card).toContain('value="345678"');
  expect(card).toContain('value="765432"');
  expectEditableCard(card);
  expect(snapshot(g)).toBe(before);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
});

test('勾上记住后设置页明示已记住与两数，取消后回未记住、数先留着', () => {
  const g = scfSettingsGame();
  ev(g, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');
    scfSetAmountDraftRememberUI(true);`);
  const before = snapshot(g);
  const card = settingsCard(g);
  expect(card).toContain('眼下已记住');
  expect(card).not.toContain('眼下未记住');
  expect(card).toContain('value="345678"');
  expect(card).toContain('value="765432"');
  expect(card).toContain('刷新或读档后，票面金额和担保金额还是你填的这两个数');
  expect(card).toContain('取消勾选就忘掉记下的数');
  expectEditableCard(card);
  /* 摆卡不改：已存草稿与整局状态分毫不动 */
  settingsCard(g);
  expect(snapshot(g)).toBe(before);
  expect(J(g, 'GAME.state.scfinance.amountDraft'))
    .toEqual({ remember: true, noteAmount: '345678', guaranteeAmount: '765432' });

  ev(g, 'scfSetAmountDraftRememberUI(false)');
  const cardOff = settingsCard(g);
  expect(cardOff).toContain('眼下未记住');
  expect(cardOff).toContain('value="345678"');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
});

test('没填明说不是数字、填错原样摆且转义，小数不悄悄改数', () => {
  const g = scfSettingsGame();
  ev(g, `scfNoteAmountUI(''); scfGuaranteeAmountUI('abc<b>');`);
  const card = settingsCard(g);
  expect(card).toContain('value=""');
  expect(card).toContain('你填的不是数字，票面金额要填数字');
  expect(card).toContain('value="abc&lt;b&gt;"');
  expect(card).not.toContain('abc<b>');
  expectEditableCard(card);
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '', guaranteeAmount: 'abc<b>' });

  ev(g, `scfNoteAmountUI('123456.50');`);
  expect(settingsCard(g)).toContain('value="123456.50"');
});

test('票据担保那一页还没摆出来时设置页明说暂无，不报错不编数', () => {
  const g = createGame();
  load(g, 'suite.js'); /* 不加载 scfinance：读口不在场 */
  const card = settingsCard(g);
  expect(card).toContain('<span>记住我填的数</span><b>暂无</b>');
  expect(card).toContain('<span>票面金额（眼下填的数）</span><b>暂无</b>');
  expect(card).toContain('<span>担保金额（眼下填的数）</span><b>暂无</b>');
  expect(card).toContain('票据与担保的金额眼下暂无，等那一页摆出来再看。');
  expect(card).not.toMatch(ARCH_WORDS);
  expect(card).not.toContain('<input');
  expect(card).not.toContain('<button');
});

test('旧档没记草稿照常读、设置页未记住；记下的往返读档后已记住，format 仍为 1', () => {
  /* 旧档：scfinance 账在、没有 amountDraft 这一项 */
  const g = scfSettingsGame();
  ev(g, `GAME.state.scfinance = { notes: [], guarantees: [], trust: null,
    log: [], lastDay: 214, lastTickDay: 214, seq: 0 };`);
  expect(ev(g, 'scfinanceRestore()')).toBe(true);
  const oldCard = settingsCard(g);
  expect(oldCard).toContain('眼下未记住');
  expect(oldCard).toContain('value="100000"');
  expect(oldCard).toContain('value="200000"');

  /* 记下的草稿随存档往返：新一页读档后设置页明示已记住与原数 */
  const g1 = scfSettingsGame();
  ev(g1, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');
    scfSetAmountDraftRememberUI(true);`);
  const saved = ev(g1, 'JSON.stringify(GAME.state.scfinance)');
  const g2 = scfSettingsGame();
  ev(g2, `GAME.state.scfinance = JSON.parse(${JSON.stringify(saved)});`);
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  const card2 = settingsCard(g2);
  expect(card2).toContain('眼下已记住');
  expect(card2).toContain('value="345678"');
  expect(card2).toContain('value="765432"');

  /* 本项不碰存档格式 */
  const saveSrc = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');
  expect(saveSrc).toContain('var TWIN_SAVE_FORMAT = 1;');
});
