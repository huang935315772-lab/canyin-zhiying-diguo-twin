/* twin v3.45 · 界面深优（ui-deep-v345.js）：v3.42–v3.44 九张
 * 新卡字阶/状态签对比/签不截断/金额不截/KPI不折断/预览回执带/
 * 触控44/焦点/禁用可读/减少动态覆盖式深优，K线终端零选择器触及。
 * 结构项待九个模块各自落地（钱账回执 aria-live、重画后焦点恢复、
 * 禁用原因 aria-describedby、组织下拉可见标签、动作钮去 aria-pressed
 * 与补 type="button"、KPI 值分金额/词两档、标题层级），清单见
 * ~/workspace/v345-ui.md；本文件只断言覆盖层与现结构已成立的事实，
 * 不把待落地项写成断言凑红绿。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v345.js'), 'utf8');
const NINE = ['store-delivery-ops.js', 'pop-route-ops.js', 'fin-ledger-ops.js',
  'org-people-ops.js', 'mkt-expect-ops.js', 'store-checkout-ops.js',
  'pop-life-ops.js', 'store-crew-ops.js', 'brand-ops.js'];
const ROOTS = ['#delivery342Box', '#popRoute342Card', '#finLedger342Box',
  '#orgPeopleCard', '#mktexpect-card', '#storecheckout343Box',
  '#popLife344Card', '#storecrew344Box', '#brand344-card'];
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '',
    textContent: '', innerHTML: '', children: [], style: {}, attrs: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] == null ? null : el.attrs[k]; },
    addEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
  };
  return el;
}
function load() {
  const head = fakeEl('head'), body = fakeEl('body');
  const document = {
    head, body, documentElement: fakeEl('html'),
    createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null,
    querySelector: () => null,
    addEventListener() {},
  };
  const ctx = { console, document };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v345.js' });
  return { ctx, head, body };
}
const ev = (g, code) => runInContext(code, g.ctx);
const css = () => ev(load(), 'UI345_CSS');

test('只装一次：样式挂 head 且 id 唯一，重复安装返回假', () => {
  const g = load();
  expect(g.head.children.filter(c => c.id === 'ui345Style').length).toBe(1);
  expect(ev(g, 'ui345Install()')).toBe(false);
  expect(g.head.children.filter(c => c.id === 'ui345Style').length).toBe(1);
  expect(SRC.match(/function ui345Install/g).length).toBe(1);
});

test('选择器只圈九卡根节点：K线终端与全站零触及', () => {
  const c = css().replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = c.split('}').map(s => s.split('{')[0].trim()).filter(Boolean)
    .flatMap(s => s.split(',').map(x => x.trim()).filter(Boolean))
    .filter(s => !s.startsWith('@media'));
  expect(selectors.length).toBeGreaterThan(80);
  for (const sel of selectors) {
    expect(ROOTS.some(r => sel.startsWith(r)), sel).toBe(true);
  }
  expect(c).not.toMatch(/kline|K线|stock|sector|orderbook/i);
  expect(c).not.toContain('::before'); // 形已在文案，不叠双形、不新增文案
  expect(c).not.toContain('content:');
});

test('九卡字阶提档：11→12、11.5→12.5、12→12.5、12.5→13、盒题14、钱账题17', () => {
  const c = css();
  for (const r of ROOTS) {
    expect(c).toContain(r + ' [style*="font-size:11.5px"]');
    expect(c).toContain(r + ' [style*="font-size:11px"]');
    expect(c).toContain(r + ' .cpNote');
  }
  expect(c).toContain('{font-size:12.5px!important;line-height:1.65}');
  expect(c).toContain('{font-size:12px!important;line-height:1.6}');
  expect(c).toContain('{font-size:13px!important;line-height:1.6}');
  expect(c).toContain('{font-size:14px!important;letter-spacing:.02em}');
  expect(c).toContain('#finLedger342Box [style*="font-size:13.5px"]');
  expect(c).toContain('{font-size:14.5px!important');
  expect(c).toContain('{font-size:17px!important;letter-spacing:.02em;color:#FFF3D6}');
  expect(c).toContain('#popRoute342Card small,#popLife344Card small');
});

test('KPI不折断金额不截：值19、格168、词值整词优先、钱账金额整笔', () => {
  const c = css();
  for (const r of ROOTS) {
    expect(c).toContain(r + ' [style*="font-size:17px"]');
    expect(c).toContain(r + ' [style*="min-width:120px"]');
  }
  expect(c).toContain('font-size:19px!important;font-weight:900');
  expect(c).toContain('overflow-wrap:break-word}');
  expect(c).toContain('{flex:1 1 168px!important;min-width:168px!important}');
  expect(c).toContain('#finLedger342Box [style*="font-size:15px"]');
  expect(c).toContain('#finLedger342Box [style*="min-width:140px"]');
  expect(c).toContain('#finLedger342Box [style*="white-space:nowrap"]');
  expect(c).toContain('overflow:visible;text-overflow:clip');
  expect(c).toContain('font-variant-numeric:tabular-nums');
  expect(c).not.toContain('text-overflow:ellipsis');
});

test('状态签带字带形且对比够：门店三色提亮、街坊裸签中性化、签不截断', () => {
  const c = css();
  for (const cls of ['dv342-good', 'storecheckout-good', 'storecrew-good']) {
    expect(c).toContain('.' + cls);
  }
  expect(c).toContain('{color:#3FBF7F;background:rgba(63,191,127,.14)}');
  expect(c).toContain('{color:#FFC24D;background:rgba(255,194,77,.13)}');
  expect(c).toContain('{color:#FF7A6B;background:rgba(255,122,107,.13)}');
  expect(c).not.toContain('#2e7d4f');
  expect(c).not.toContain('#9a6b12');
  expect(c).not.toContain('#b3372c');
  expect(c).toContain('#popRoute342Card .pill,#popLife344Card .pill');
  expect(c).toContain('background:rgba(125,195,255,.14);color:#CFE6F7');
  expect(c).toContain('#popRoute342Card .pill.gold,#popLife344Card .pill.gold');
  expect(c).toContain('white-space:normal;overflow:visible;text-overflow:clip');
  expect(c).toContain('white-space:nowrap;overflow:visible;text-overflow:clip');
});

test('预览与回执结论带：门店预览行、九卡回执、街坊状态行', () => {
  const c = css();
  for (const sel of ['#delivery342Box .dv342-line:has(>b)',
    '#storecheckout343Box .storecheckout-line:has(>b)',
    '#storecrew344Box .storecrew-line:has(>b)',
    '#orgPeopleCard .orgpeople-msg', '#mktexpect-card .mktexpect-msg',
    '#brand344-card .brand344-msg', '#delivery342Box .dv342-msg',
    '#finLedger342Box [style*="margin-top:8px;font-size:12px"]',
    '#popRoute342Card .popRoute342Msg:not(:empty)',
    '#popLife344Card .popLife344Msg:not(:empty)']) {
    expect(c).toContain(sel);
  }
  expect(c).toContain('border-left:3px solid var(--gold,#F09A1F)');
  expect(c).toContain('background:rgba(232,137,12,.07)');
  expect(c).toContain('{font-size:16px;color:#FFE1A1;white-space:nowrap}');
  expect(c).toContain('.toolRow:has(>span:empty)');
});

test('触控44/焦点圈/禁用可读/选中店/下拉/强弱条/减少动态', () => {
  const c = css();
  for (const r of ROOTS) {
    expect(c).toContain(r + ' button');
    expect(c).toContain(r + ' button:focus-visible');
    expect(c).toContain(r + ' button[disabled]');
  }
  expect(c).toContain('min-height:44px;min-width:44px');
  expect(c).toContain('touch-action:manipulation');
  expect(c).toContain('outline:2px solid var(--gold,#F09A1F);outline-offset:2px');
  expect(c).toContain('opacity:1!important;color:var(--mut);border-style:dashed!important');
  expect(c).toContain('#popRoute342Card button[aria-pressed="true"]');
  expect(c).toContain('box-shadow:inset 0 -3px 0 var(--gold,#F09A1F)');
  expect(c).toContain('#orgPeopleCard select{max-width:100%');
  expect(c).toContain('background:rgba(10,28,52,.88)!important;color:#EAF2FB');
  expect(c).toContain('min-width:min(240px,100%)!important');
  expect(c).toContain('{min-width:3px}');
  expect(c).toContain('@media(prefers-reduced-motion:reduce)');
  expect(c).toContain('{transition:none!important;animation:none!important}');
  expect(c).toContain('{transform:none!important}');
  expect(c).not.toContain('transition:all');
  expect(c).not.toContain('outline:none');
});

test('九卡现结构事实：回执 aria-live（钱账除外待补）、状态带形带字、花钱先确认', () => {
  for (const f of NINE) {
    const s = fs.readFileSync(path.join(SB, f), 'utf8');
    expect(s, f).toContain('min-height:44px');
    expect(s, f).toMatch(/confirm/);
    const code = s.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code, f).not.toMatch(ARCH_WORDS); // 界面文案只写游戏世界
  }
  for (const f of NINE.filter(x => x !== 'fin-ledger-ops.js')) {
    const s = fs.readFileSync(path.join(SB, f), 'utf8');
    expect(s, f).toContain('role="status"');
    expect(s, f).toContain('aria-live="polite"');
  }
  // 门店三卡状态签：形+字成对（●顺/▲慢紧/■暂缺），不只靠色
  for (const f of ['store-delivery-ops.js', 'store-checkout-ops.js', 'store-crew-ops.js']) {
    const s = fs.readFileSync(path.join(SB, f), 'utf8');
    expect(s, f).toContain("mark: '●'");
    expect(s, f).toContain("mark: '▲'");
    expect(s, f).toContain("mark: '■'");
  }
});
