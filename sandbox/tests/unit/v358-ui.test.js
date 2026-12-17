/* twin v3.58 · 界面精修（ui-deep-v358.js）：行情终端深色高级化、
 * 3D 场景外框明亮玻璃、启动界面暖光仪式感。只断言样式注入、
 * 关键选择器与选择器在源文件中的真实依据，不改逻辑数值存档。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v358.js'), 'utf8');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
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
  runInContext(SRC, ctx, { filename: 'ui-deep-v358.js' });
  return { ctx, head, body };
}
const ev = (g, code) => runInContext(code, g.ctx);
const css = () => ev(load(), 'UI358_CSS');

test('样式注入且 install 幂等：只挂一份，重复安装不叠加', () => {
  const g = load();
  const styles = () => g.head.children.filter(c => c.id === 'ui358-style');
  expect(styles().length).toBe(1);
  expect(styles()[0].textContent).toBe(ev(g, 'UI358_CSS'));
  expect(ev(g, 'ui358Install()')).toBe(true);
  expect(ev(g, 'ui358Install()')).toBe(true);
  expect(styles().length).toBe(1);
  expect(SRC.match(/function ui358Install/g).length).toBe(1);
});

test('行情终端：外框/面板分层/周期钮/图面读数/指数条选择器齐全', () => {
  const c = css();
  for (const sel of ['#capKlineBox327>div', '#capSectorBar327 .sectorIndexBar',
    '#capKlineBox327 [style*="background:#0b1626"]',
    '#capKlineBox327 [data-kltperiod]',
    '#capKlineBox327 [data-kltperiod][aria-pressed="true"]',
    '#capKlineBox327 [data-kltperiod]:focus-visible',
    '#kltCanvas', '#kltReadout']) {
    expect(c, sel).toContain(sel);
  }
  expect(c).toContain('border-radius:18px!important');
  expect(c).toContain('font-variant-numeric:tabular-nums lining-nums');
  expect(c).toContain('filter:saturate(1.16) brightness(1.07)');
});

test('行情终端：红涨绿跌逐色还原提亮，不被明亮页深字压住', () => {
  const c = css();
  expect(c).toContain('#sheet #capKlineBox327 *{color:#EAF2FB!important}');
  expect(c).toContain('[style*="color:#f0433a"]');
  expect(c).toContain('{color:#FF6B5E!important}');
  expect(c).toContain('[style*="color:#2ebd85"]');
  expect(c).toContain('{color:#35D99A!important}');
  expect(c).toContain('[style*="color:#8fa3bf"]');
  expect(c).toContain('[style*="color:#d33"]');
  expect(c).toContain('[style*="color:#1a9e54"]');
  // 五档盘口/键值行细分隔与悬停
  expect(c).toContain('[style*="line-height:1.9"]');
  expect(c).toContain('[style*="line-height:2"]');
});

test('3D 外框：门店/总部/房产三根同语言，明亮玻璃与按钮三档', () => {
  const c = css();
  for (const root of ['#decor3dRoot', '#hqDecorRoot', '#homeDecorRoot']) {
    expect(c, root).toContain('body ' + root);
  }
  for (const p of ['d3', 'hq3', 'hd3']) {
    for (const cls of ['-top', '-bottom', '-title', '-store', '-btn', '-btn.on',
      '-stage', '-side', '-plan', '-tab.on', '-card', '-card.on', '-stats',
      '-apply', '-save', '-hint', '-selbar', '-toast']) {
      expect(c, p + cls).toContain('.' + p + cls);
    }
  }
  expect(c).toContain('backdrop-filter:blur(14px) saturate(1.25)');
  expect(c).toContain('linear-gradient(160deg,#FFC456,#F09A1F)!important');
  expect(c).toContain('.d3-peakcard');
  expect(c).toContain('.hq3-depts');
  expect(c).toContain('.hd3-timelabel');
});

test('启动界面：街景提亮/明亮玻璃卡/金主钮/时段牌/首帧遮罩', () => {
  const c = css();
  for (const sel of ['body #twin-start-screen canvas.ss-night',
    'body #twin-start-screen .ss-veil',
    'body #twin-start-screen[data-phase="day"] .ss-veil',
    'body #twin-start-screen .ss-ledger',
    'body #twin-start-screen .ss-moment',
    'body #twin-start-screen button.ss-primary',
    'body #twin-start-screen button.ss-ghost',
    'body #twin-start-screen .ss-phase-dock',
    'body #twin-start-screen button.ss-phase-btn[aria-pressed="true"]',
    'body #twin-start-cover .ss-cover-halo',
    'body #twin-start-cover .ss-cover-dots i']) {
    expect(c, sel).toContain(sel);
  }
  expect(c).toContain('filter:brightness(1.13) saturate(1.16)');
});

test('选择器依据真实存在：逐项能在源文件里 grep 到', () => {
  const kline = read('kline-terminal-ui.js');
  for (const s of ['id="kltCanvas"', 'id="kltReadout"', 'data-kltperiod',
    '#0b1626', '#f0433a', '#2ebd85', '#8fa3bf']) {
    expect(kline, s).toContain(s);
  }
  const capital = read('capital/capital.js');
  expect(capital).toContain('id="capKlineBox327"');
  expect(capital).toContain('id="capSectorBar327"');
  expect(read('sector-index-ops.js')).toContain('class="sectorIndexBar"');
  const decor = read('storeops/decor3d.js');
  for (const s of ["root.id = 'decor3dRoot'", "root.id = 'hqDecorRoot'",
    '.d3-top', '.d3-btn', '.d3-stage', '.d3-side', '.d3-peakcard',
    '.hq3-top', '.hq3-btn', '.hq3-stage', '.hq3-depts']) {
    expect(decor, s).toContain(s);
  }
  const home = read('founder/home3d.js');
  for (const s of ["root.id = 'homeDecorRoot'", '.hd3-top', '.hd3-btn',
    '.hd3-stage', '.hd3-side', '.hd3-timelabel']) {
    expect(home, s).toContain(s);
  }
  const start = read('startscreen.js');
  for (const s of ['#twin-start-screen', '.ss-veil', '.ss-ledger',
    '.ss-phase-dock', 'button.ss-primary', 'button.ss-ghost',
    '#twin-start-cover', '.ss-cover-halo']) {
    expect(start, s).toContain(s);
  }
});

test('配色再校准：暖象牙奶油底+墨绿骨架+黄铜金+鼠尾草关键值齐全', () => {
  const c = css();
  for (const v of ['#F3EAD8', '#EFE6D2', '#173F33', '#1E4D3E', '#12352B',
    '#C99A3C', '#E9C46A', '#A8BFA5', '#DCE5D0', '#1E332A']) {
    expect(c, v).toContain(v);
  }
  // 卡片三档明度：底 < 卡 < 重点卡
  expect(c).toContain('linear-gradient(165deg,#F9F1DE,#F0E5CC)!important');
  expect(c).toContain('.kpiRow .kpiS:first-child{background:linear-gradient(160deg,#FCF2D8,#F2DFAE)!important');
  // 顶栏/左导航深墨绿锚点配金字金边
  expect(c).toContain('#top{background:linear-gradient(160deg,#1E4D3E,#173F33 55%,#12352B)!important');
  expect(c).toContain('#rail{background:linear-gradient(175deg,#1E4D3E,#173F33 55%,#12352B)!important');
  expect(c).toContain('#top .brand .bt{color:#E9C46A');
  expect(c).toContain('#rail button.on{');
  expect(c).toContain('box-shadow:inset 3px 0 0 #E9C46A');
  // 地图更浓郁：饱和对比提升+暖色罩
  expect(c).toContain('#center canvas{filter:saturate(1.38) contrast(1.08) brightness(1.02) sepia(.12)}');
});

test('配色再校准：排在文件后部覆盖 v357 白与前部近白，白面积收敛', () => {
  const c = css();
  const at = c.indexOf(':root{--ink:#1E332A');
  expect(at).toBeGreaterThan(c.indexOf('#capKlineBox327>div'));
  expect(at).toBeGreaterThan(c.indexOf('ss-cover-dots'));
  const layer = c.slice(at);
  // 校准层内不再出现纯白/近白大面积值
  expect(layer).not.toContain('#FFFDF8');
  expect(layer).not.toContain('#FFFFFF');
  expect(layer).not.toContain('rgba(255,255,255,.9');
  expect(layer).not.toContain('rgba(255,253,248');
  // 逐项覆盖 v357 的白：抽屉/玻璃/卡/按钮/地图控件
  for (const sel of ['#sheet{background:linear-gradient(170deg,#F1E7D0,#E7E0C4)!important',
    '.glass{background:linear-gradient(165deg,rgba(247,238,219,.93)',
    '.miniCard,.revCard,.kpiS,.kpi3,.bcard,.dept,.camp,.kbCard',
    '.actBtn,#sheet .actBtn{',
    '#districts button,#mapTools button{background:linear-gradient(160deg,#F7EEDB,#EFE6D2)!important',
    '#sheet .sh{background:linear-gradient(120deg,#1E4D3E,#173F33 60%,#2A5A47)!important',
    '#ticker{background:linear-gradient(90deg,#173F33']) {
    expect(layer, sel).toContain(sel);
  }
  // 行情终端深色保留但统一墨绿金；3D 外框与启动界面跟上
  expect(layer).toContain('linear-gradient(165deg,#1E4D3E,#14342B 55%,#12352B)!important');
  expect(layer).toContain('body #decor3dRoot .d3-top *');
  expect(layer).toContain('body #twin-start-screen .ss-ledger{');
  expect(layer).toContain('linear-gradient(165deg,rgba(249,241,222,.97),rgba(231,224,196,.95))');
  // 私人生活/供应链/恋爱卡同层奶油
  expect(layer).toContain('.personal355-card,.supply356-card,.romance356-card');
});

test('配色再校准选择器依据真实存在：主界面骨架与三张新卡', () => {
  const imm = read('immersion-ui.js');
  for (const s of ['#top', '#rail', '#sheet .sh', '#sheetTabs', '#ticker',
    '#districts', '#mapTools', '.dept', '.kbCard', '#evPanel', '.glass',
    '.wbNav', '.spd button', '#toast']) {
    expect(imm, s).toContain(s);
  }
  expect(read('personal355.js')).toContain('class="personal355-card"');
  expect(read('supply356.js')).toContain('class="supply356-card"');
  expect(read('romance356.js')).toContain('class="romance356-card"');
});

test('只动样式：无新增文案、无存档读写、无实现词、减少动态', () => {
  const c = css();
  expect(c).not.toContain('content:');
  expect(c).not.toMatch(ARCH_WORDS);
  expect(SRC).not.toMatch(/localStorage|sessionStorage|GAME\.state/);
  expect(c).toContain('@media (prefers-reduced-motion: reduce)');
  expect(c).toContain('transition:none!important');
  expect(c).not.toContain('outline:none');
});
