/* 审批中心「提交审批」#naGo（appr.js renderAppr）：
 * 根因（2026-12-08 复现）：按钮监听本来就绑着，填表提交一直是通的
 * （SP-2026-141、待审批 40→41、预算占用 +¥10,000）；死的是空表单点击——
 * 只弹一条瞬时 toast「请填写申请人与具体事项。」，页面内容、待审批数、
 * 预算占用全部不变，快照式点测看不到任何变化，判为死按钮。
 * hq.js deptWorkbench / renderMod 里根本没有「提交审批」按钮（已全仓 grep 核实），
 * wb.js wbApprovals 也没有；唯一的提交按钮就是 appr.js #naGo。
 * 修法（待批：appr.js 属手工同步项，本文件测试先行、补丁见文件头注释）：
 *   ① #naGo 旁加常驻 <span id="naMsg">；
 *   ② 空表单点击把「请先填申请人与具体事项。」写进 #naMsg（红色常驻），不只弹 toast；
 *   ③ 提交成功后重绘完再把「✔ 已提交 SP-2026-xxx · 待审批 N 件」写进新页面的 #naMsg。
 * 本文件「空表单点击」用例在补丁落地前为红（复现缺陷），落地后变绿；
 * 其余用例现在即绿。跑法：cd sandbox && npx vitest run tests/unit/appr-submit.test.js */
import { describe, it, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';

const registry = {};
class FakeEl {
  constructor(tag, id) {
    this.tagName = tag; this.id = id || ''; this.className = ''; this.textContent = '';
    this.dataset = {}; this.style = {}; this._html = ''; this._handlers = {};
    this.value = ''; this.options = []; this._data = {};
  }
  set innerHTML(v) {
    this._html = String(v);
    const re = /<(input|select|button|div|span|tr)[^>]*\bid="([^"]+)"[^>]*>/g; let m;
    while ((m = re.exec(this._html))) {
      if (!registry[m[2]]) registry[m[2]] = new FakeEl(m[1], m[2]);
      const el = registry[m[2]];
      el._handlers = {}; // 重绘即换新元素
      if (m[1] === 'input') { const vm = m[0].match(/value="([^"]*)"/); el.value = vm ? vm[1] : ''; }
      if (m[1] === 'select') {
        const sm = this._html.match(new RegExp('<select[^>]*\\bid="' + m[2] + '"[^>]*>([\\s\\S]*?)</select>'));
        const opts = sm ? [...sm[1].matchAll(/<option[^>]*>([^<]*)</g)].map(x => x[1]) : [];
        el.options = opts; el.value = opts[0] || '';
      }
    }
    this._data = {};
    const bre = /<button[^>]*data-([a-z0-9]+)="([^"]+)"[^>]*>/g; let b;
    while ((b = bre.exec(this._html))) {
      const el = new FakeEl('button'); el.dataset[b[1]] = b[2];
      (this._data['[data-' + b[1] + ']'] = this._data['[data-' + b[1] + ']'] || []).push(el);
    }
  }
  get innerHTML() { return this._html; }
  addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); }
  click() { (this._handlers.click || []).forEach(fn => fn.call(this)); }
  querySelectorAll(sel) { return (this._data && this._data[sel]) || []; }
  querySelector(sel) {
    if (sel && sel[0] === '#') return registry[sel.slice(1)] || new FakeEl('div');
    return new FakeEl('div');
  }
  appendChild() {} setAttribute() {} getAttribute() { return null; }
}

function setup() {
  for (const k of Object.keys(registry)) delete registry[k];
  const ctx = createGame();
  const toasts = [];
  ctx.toastMsg = (m) => { toasts.push(m); };
  ctx.portraitImg = () => '';
  ctx.$ = (sel) => {
    if (typeof sel === 'string' && sel[0] === '#') {
      const id = sel.slice(1);
      if (!registry[id]) registry[id] = new FakeEl('div', id);
      return registry[id];
    }
    return new FakeEl('div');
  };
  ctx.document = {
    getElementById: (id) => registry[id] || null,
    querySelector: () => new FakeEl('div'), querySelectorAll: () => [],
    addEventListener: () => {}, removeEventListener: () => {}, createElement: () => new FakeEl('div'),
  };
  put(ctx, 'SIM', null);
  ev(ctx, `SIM = { day: 214, today: { rev: 0 }, lastSettle: null,
    _taxYm: function (day) { var dt = gameDate(day); var m = dt.getMonth() + 1; return { y: dt.getFullYear(), m: m, q: Math.ceil(m / 3), ym: dt.getFullYear() + '-' + String(m).padStart(2, '0') }; },
    cashHistory: [] };`);
  const B = new FakeEl('div');
  put(ctx, '__B', B);
  ev(ctx, `renderAppr(__B)`);
  return { ctx, B, toasts };
}
function pendCount(ctx) { return ev(ctx, `APPR.filter(a=>a.status==='待审批').length`); }
function heldTotal(ctx) { return ev(ctx, `Object.values(BUDGET_HELD).reduce((n,v)=>n+v,0)`); }

describe('审批中心提交审批 #naGo', () => {
  it('填表提交走通：建单 SP-2026-141、待审批 40→41、预算占用冻结 ¥10,000', () => {
    const { ctx, toasts } = setup();
    expect(pendCount(ctx)).toBe(40);
    expect(heldTotal(ctx)).toBe(3878581);
    registry.naWho.value = '王磊';
    registry.naTitle.value = '11 月蔬菜批量采购';
    registry.naAmt.value = '10000';
    registry.naGo.click();
    expect(pendCount(ctx)).toBe(41);
    expect(heldTotal(ctx)).toBe(3888581);
    expect(ev(ctx, `APPR[0].no`)).toBe('SP-2026-141');
    expect(toasts.join('')).toContain('SP-2026-141');
  });
  it('空表单点击被正确拦截：不建单、不冻结预算', () => {
    const { ctx } = setup();
    registry.naGo.click();
    expect(pendCount(ctx)).toBe(40);
    expect(heldTotal(ctx)).toBe(3878581);
  });
  it('空表单点击必须留下常驻提示（不只是瞬时 toast），否则点测看不见', () => {
    const { ctx, B } = setup();
    const htmlBefore = B._html;
    registry.naGo.click();
    // 补丁后：#naMsg 常驻在页面上，写明缺什么
    expect(registry.naMsg, '页面上应有常驻提示位 #naMsg').toBeTruthy();
    expect(registry.naMsg.textContent).toContain('请先填');
    expect(B._html).not.toBe(htmlBefore); // 页面内容有可见变化
  });
  it('提交成功后常驻确认文案回显新单号与待审批数', () => {
    const { ctx } = setup();
    registry.naWho.value = '王磊';
    registry.naTitle.value = '11 月蔬菜批量采购';
    registry.naAmt.value = '10000';
    registry.naGo.click();
    expect(registry.naMsg, '页面上应有常驻提示位 #naMsg').toBeTruthy();
    expect(registry.naMsg.textContent).toContain('SP-2026-141');
    expect(registry.naMsg.textContent).toContain('41');
  });
});

/* v1.8 任务 3：审批提示「自动定级」四字定案保留——属游戏世界审批制度，不违规。
 * 本用例锁定它仍在发起审批表单原位，一字不动；改动它即红。 */
describe('审批提示「自动定级」保留（v1.8 定案）', () => {
  it('发起审批表单仍带有按金额自动定级的提示', () => {
    const { B } = setup();
    expect(B._html).toContain('提交后按金额自动定级：≤¥5 万两级，¥5–50 万三级，>¥50 万或重大投资加董事会；申请人回避本级。');
  });
});
