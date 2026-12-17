/* twin v3.41 · 界面深优（ui-deep-v341.js）：v3.38–v3.40 九张
 * 新卡字阶/状态签/对比度/触控/焦点/截断/减少动态覆盖式深优，
 * 设备食安 es339-* 整卡样式补齐，K线终端零选择器触及；另带
 * 创始人收口只读条，只读创始人总览现账、不写账不落键。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v341.js'), 'utf8');
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '',
    textContent: '', innerHTML: '', children: [], style: {}, attrs: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] == null ? null : el.attrs[k]; },
    addEventListener() {},
    querySelector(sel) {
      const hit = el.children.find(c =>
        (sel[0] === '.' && String(c.className).split(' ').includes(sel.slice(1))) ||
        (sel[0] === '#' && c.id === sel.slice(1)));
      return hit || null;
    },
    querySelectorAll() { return []; },
  };
  return el;
}
function load(extra) {
  const head = fakeEl('head'), body = fakeEl('body');
  const document = {
    head, body, documentElement: fakeEl('html'),
    createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null,
    querySelector: sel => body.querySelector(sel),
    addEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = Object.assign({ console, document, MutationObserver: FakeMO }, extra || {});
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v341.js' });
  return { ctx, head, body };
}
const ev = (g, code) => runInContext(code, g.ctx);
const css = () => ev(load(), 'UI341_CSS');

test('只装一次：样式挂 head 且 id 唯一，重复安装返回假', () => {
  const g = load();
  expect(g.head.children.filter(c => c.id === 'ui341Style').length).toBe(1);
  expect(ev(g, 'ui341Install()')).toBe(false);
  expect(g.head.children.filter(c => c.id === 'ui341Style').length).toBe(1);
  expect(SRC.match(/function ui341Install/g).length).toBe(1);
});

test('九卡字阶提档：11→12、11.5→12.5、小节13.5、盒题14、KPI 19不折断', () => {
  const c = css();
  for (const id of ['orgPageCard', 'marginCard', 'rivalSent338Card', 'orgDynCard',
    'founderViewCard', 'orgLoopCard', 'maIntegCard', 'mktRegionCard']) {
    expect(c).toContain('#' + id + ' [style*="font-size:11.5px"]');
  }
  expect(c).toContain('{font-size:12.5px!important;line-height:1.7}');
  expect(c).toContain('{font-size:12px!important}');
  expect(c).toContain('{font-size:13.5px!important');
  expect(c).toContain('{font-size:14px!important');
  for (const id of ['marginCard', 'rivalSent338Card', 'founderViewCard',
    'maIntegCard', 'mktRegionCard']) {
    expect(c).toContain('#' + id + ' [style*="font-size:17px"]');
    expect(c).toContain('#' + id + ' [style*="min-width:120px"]');
  }
  expect(c).toContain('font-size:19px!important');
  expect(c).toContain('white-space:nowrap');
  expect(c).toContain('flex:1 1 156px!important');
});

test('状态签去恒绿：竞品裸签中性化、设备食安裸签带形、涨跌红提亮不双形', () => {
  const c = css();
  expect(c).toContain('#rivalSent338Card .pill{background:rgba(125,195,255,.14);color:#CFE6F7');
  expect(c).not.toContain('#rivalSent338Card .pill::before');
  expect(c).toContain('#equipSafe339Box .pill:not(.mid):not(.warn):not(.gold)');
  expect(c).toContain('content:"●"');
  for (const id of ['marginCard', 'founderViewCard', 'maIntegCard']) {
    expect(c).toContain('#' + id + ' [style*="color:#d33"]');
  }
  expect(c).toContain('{color:#FF7A6B!important}');
  expect(c).not.toContain('content:"▲ "');
  expect(c).toContain('border-color:#3FBF7F!important');
});

test('设备食安整卡补齐：note/msg/row/line/go/log 全套不再裸奔', () => {
  const c = css();
  for (const cls of ['es339-note', 'es339-msg', 'es339-row', 'es339-line', 'es339-go', 'es339-log']) {
    expect(c).toContain('#equipSafe339Box .' + cls);
  }
  expect(c).toContain('#equipSafe339Box .es339-line b{color:#EAF2FB');
  expect(c).toContain('min-height:44px;padding:10px 16px');
});

test('触控44/焦点圈/禁用可读/页签/预览带/表单不撑破', () => {
  const c = css();
  expect(c).toContain('min-height:44px;touch-action:manipulation');
  expect(c).toContain('#orgPageCard button:focus-visible');
  expect(c).toContain('#mktRegionCard select:focus-visible');
  expect(c).toContain('outline:2px solid var(--gold,#F09A1F);outline-offset:2px');
  expect(c).toContain('button[disabled]');
  expect(c).toContain('border-style:dashed!important');
  expect(c).toContain('#orgPageCard [role=tablist]{display:flex;flex-wrap:wrap');
  expect(c).toContain('[aria-selected="true"]');
  for (const sel of ['[data-mg-buy-preview]', '[data-mg-sell-preview]',
    '[data-fv-stake-preview]', '[data-fv-dividend-preview]', '.rs338-preview']) {
    expect(c).toContain(sel);
  }
  expect(c).toContain('border-left:3px solid var(--gold,#F09A1F)');
  expect(c).toContain('input[type="number"]{text-align:right');
  expect(c).toContain('max-width:100%;text-overflow:ellipsis');
  expect(c).toContain('max-width:100%;box-sizing:border-box');
});

test('长名金额/宽表防御/减少动态/K线零触及/无实现词进界面文案', () => {
  const c = css();
  expect(c).toContain('overflow-wrap:break-word;scroll-margin-top:70px');
  expect(c).toContain('table');
  expect(c).toContain('overflow-x:auto');
  expect(c).toContain('@media(prefers-reduced-motion:reduce)');
  expect(c).toContain('transition:none!important');
  expect(c).not.toMatch(/klt|klTerm|kline|cap-stocks|#capBody/i);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  const strip = ev(load(), `ui341FounderStripHTML({listed:true,controlTxt:'控股 51%，过半数',
    calendar:[],plans:{stake:null,dividend:null}})`);
  expect(strip).not.toMatch(ARCH_WORDS);
});

test('创始人收口只读条：最近日子/提醒/控股账户，暂缺明说不编', () => {
  const g = load();
  const html = ev(g, `ui341FounderStripHTML({
    listed: true, controlTxt: '控股 51.2%，过半数，话语权在老板手里',
    calendar: [
      { kind: '解禁', title: '发起人股解禁', dateTxt: '2027年1月5日', daysLeft: 20, past: false },
      { kind: '分红', title: '年度分红除权', dateTxt: '2027年6月1日', daysLeft: 167, past: false }],
    plans: { stake: { direction: 'watch' }, dividend: null } })`);
  expect(html).toContain('老板收口 · 下一步只看这几件');
  expect(html).toContain('解禁 · 发起人股解禁');
  expect(html).toContain('2027年1月5日');
  expect(html).toContain('还有 20 天');
  expect(html).toContain('增减持意向提醒已设');
  expect(html).toContain('分红再投资计划还没设');
  expect(html).toContain('不自动下单');
  expect(html).toContain('个人账户与集团账户分开摆');
  const unlisted = ev(g, `ui341FounderStripHTML({listed:false,controlTxt:'控股比例暂缺',
    calendar:[],plans:{stake:null,dividend:null}})`);
  expect(unlisted).toContain('还没挂牌');
  expect(unlisted).toContain('不假装已经上市');
  expect(unlisted).toContain('控股比例暂缺');
  const today = ev(g, `ui341FounderStripHTML({listed:true,controlTxt:'控股 51%',
    calendar:[{kind:'解禁',title:'限售解禁',dateTxt:'2026年12月16日',daysLeft:0,past:false}],
    plans:{stake:null,dividend:{reinvestPct:30}}})`);
  expect(today).toContain('就是今天');
  expect(today).toContain('分红再投资计划已设');
});

test('只读条独立注入幂等：卡在才挂、挂一次、读不到现账不挂不报错', () => {
  const view = { listed: true, controlTxt: '控股 51%', calendar: [],
    plans: { stake: null, dividend: null } };
  const g = load({ founderViewView: () => view });
  expect(ev(g, 'ui341MountFounderStrip()')).toBe(false); // 卡还没摆出来
  const card = fakeEl('div'); card.id = 'founderViewCard';
  g.body.appendChild(card);
  expect(ev(g, 'ui341MountFounderStrip()')).toBe(true);
  expect(card.children.length).toBe(1);
  expect(card.children[0].className).toBe('ui341-strip');
  expect(card.children[0].innerHTML).toContain('老板收口');
  expect(ev(g, 'ui341MountFounderStrip()')).toBe(false); // 不重复挂
  expect(card.children.length).toBe(1);
  const bare = load(); // 没有创始人现账函数时安静不挂
  const card2 = fakeEl('div'); card2.id = 'founderViewCard';
  bare.body.appendChild(card2);
  expect(ev(bare, 'ui341MountFounderStrip()')).toBe(false);
  expect(card2.children.length).toBe(0);
  expect(SRC).not.toMatch(/GAME\.state|founderViewSetPlan|founderViewTick/);
});
