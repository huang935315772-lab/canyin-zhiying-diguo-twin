/* v2.61 开发组 3 组：孤儿入口清理（承 v2.60 自检二期名单）。
 * 逐项结论：
 *  - 已删：platforms 旧竞价/一口价谈抽成死绑定（data-platbid /
 *    data-platreneg，界面已改走流量位竞价与多轮谈判桌；platPlaceBid /
 *    platRenegotiate 本体与 GAME.mut.platforms 入口保留，旧档竞价照常
 *    结算）；proj.js 法务 btn 的 arg 参数与 data-law-arg（无调用方传
 *    非空值、handler 不读）；brands data-brand-msg、immersion data-imm-q
 *    两个无人读的展示标记。
 *  - 保留：replay data-replay-view（独立卡片标记，区分 bare 内层，旧
 *    测试按此认卡）；region data-region-action / data-cluster（区域卡片
 *    对宿主的标记契约，按钮靠 onclick 直调 GAME.mut.region.*）。
 *  - 已改说法：finance 参数 sources/note、crisis 动作 note 的开发口径
 *    字符串改成游戏世界说法（虽不上屏，日后摆上报告也不违规）。
 *  - 不动：capital.marketEvent 未上市前不注册（见 v260-audit）。 */
import { test, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = rel => fs.readFileSync(path.join(SB, rel), 'utf8');
/* 剥注释保字符串（同 v260-audit）：清理说明写在注释里不算残留。 */
function stripComments(src) {
  let out = '', i = 0, state = null;
  while (i < src.length) {
    const c = src[i], n = src[i + 1] || '';
    if (state) {
      out += c;
      if (c === '\\' && i + 1 < src.length) { out += src[i + 1]; i += 2; continue; }
      if (c === state) state = null;
      i++; continue;
    }
    if (c === "'" || c === '"' || c === '`') { state = c; out += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') { out += ' '; i++; } continue; }
    if (c === '/' && n === '*') {
      out += '  '; i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { out += src[i] === '\n' ? '\n' : ' '; i++; }
      if (i < src.length) { out += '  '; i += 2; }
      continue;
    }
    out += c; i++;
  }
  return out;
}
const clean = rel => stripComments(read(rel));

test('已删：platforms 死绑定不存在，替代入口（流量位竞价/谈判桌）发出且绑定，本体与 mut 入口保留', () => {
  const src = clean('platform/platforms.js');
  expect(src).not.toContain("[data-platbid']");
  expect(src).not.toMatch(/dataset\.platbid(?![A-Za-z])/);
  expect(src).not.toContain("[data-platreneg']");
  expect(src).not.toMatch(/dataset\.platreneg(?![A-Za-z])/);
  /* 替代入口可达：发出与绑定两边都在 */
  for (const attr of ['data-platslotbid', 'data-platbidcustom', 'data-platnegstart', 'data-platnegoffer']) {
    expect(src).toContain(attr + '="');
    expect(src).toContain("querySelectorAll('[" + attr + "]')");
  }
  /* 本体与 mut 入口保留：旧档竞价排名照常结算、一口价谈抽成 API 不断 */
  expect(src).toContain('function platPlaceBid(');
  expect(src).toContain('function platRenegotiate(');
  expect(src).toContain('placeBid: function');
  expect(src).toContain('renegotiate: function');
});

test('已删：法务 btn 的 arg 参数与 data-law-arg 不存在，红色按钮仍渲染', () => {
  const src = clean('proj.js');
  expect(src).not.toContain('data-law-arg');
  expect(src).not.toContain('lawArg');
  expect(src).toContain('const btn = (act, id, text, red) =>');
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  put(g, '__el', { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] });
  ev(g, 'renderLawContracts(__el, null, null)');
  const html = ev(g, '__el.innerHTML');
  expect(html).toContain('data-law-act="terminate"');
  expect(html).toContain('class="actBtn red" data-law-act="terminate"'); /* red 第四参生效 */
  expect(html).not.toContain('data-law-arg');
});

test('已删：brand-msg / imm-q 展示标记不存在，消息行与待办行照常渲染', () => {
  expect(clean('brands/brands.js')).not.toContain('data-brand-msg');
  const imm = clean('immersion-ui.js');
  expect(imm).not.toContain('data-imm-q=');
  expect(imm).toContain('data-imm-qgo="'); /* 处理按钮入口保留 */
  expect(imm).toContain("querySelectorAll('[data-imm-qgo]')");
});

test('保留：replay-view 与 region 两标记在位且源码注明保留理由', () => {
  const replay = read('replay/replay-ui.js');
  expect(replay).toContain('data-replay-view="1"');
  expect(replay).toContain('旧测试按此认卡');
  const region = read('region.js');
  expect(region).toContain('data-region-action="setupHQ"');
  expect(region).toContain('data-cluster="');
  expect(region).toContain('标记契约');
  expect(region).toContain("onclick=\"GAME.mut.region.setupHQ("); /* 按钮靠直调，不靠标记绑定 */
});

test('已改说法：finance sources/note 与 crisis 动作 note 无开发口径字符串', () => {
  const devWords = ['稿 §', '稿价', 'opts.', 'SPLICE', '一期', '二期', '拍板题', '过渡值', '未接入', '出厂默认', '旧口径', 'CRISIS_PARAMS.', 'kitchen.'];
  const fin = clean('finance/accounting.js');
  const psBlock = /sources: \{([\s\S]*?)\},\s*\n\s*note: '([^']*)'/.exec(fin);
  expect(psBlock).toBeTruthy();
  for (const w of devWords) expect(psBlock[1] + psBlock[2]).not.toContain(w);
  const crisis = clean('crisis/crisis.js');
  const notes = [...crisis.matchAll(/\{ label: '[^']*', center: '\w+', cost: \d+, quality: \d+, heat: -?\d+, note: '([^']*)' \}/g)]
    .map(m => m[1]);
  expect(notes.length).toBeGreaterThan(25);
  for (const note of notes) {
    expect(note.length).toBeGreaterThan(5);
    for (const w of devWords) expect(note).not.toContain(w);
    expect(note).not.toMatch(/v2\.\d+/);
  }
});
