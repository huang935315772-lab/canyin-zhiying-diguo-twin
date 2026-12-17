/* v2.80 入口盘点补挂（wb.js）：此前有动作/有数没界面入口的四处摆回工作台。
 * 锁四件事——绩效页涨薪真调 GAME.mut.employees.raise 且工资真涨、
 * 绩效不够格明说拒绝且工资不动；品牌营销页会员分层/沉睡/跟进人数真读；
 * 审计页风险读数真读、没数明说；CEO 办公室工作报告页年度目标真读。
 * 另锁新增文案无架构词。 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function fakeBtn(id) {
  return {
    dataset: { wb280Raise: String(id) }, disabled: false, textContent: '涨薪 ¥500', _fn: null,
    addEventListener(type, fn) { if (type === 'click') this._fn = fn; },
    click() { if (this._fn) this._fn(); },
  };
}
function fakeEl() {
  const el = {
    _html: '', firstChild: null, inserted: [], msg: { textContent: '' }, sals: {}, btns: [],
    style: {}, dataset: {},
    insertBefore(card) { el.inserted.push(card.innerHTML); },
    querySelector(sel) {
      if (sel === '#wb280RaiseMsg') return el.msg;
      const m = /data-wb280-sal="([^"]+)"/.exec(sel);
      if (m) return el.sals[m[1]] || (el.sals[m[1]] = { textContent: '' });
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '[data-wb280-raise]') {
        if (!el.btns.length) {
          el.btns = [...el._html.matchAll(/data-wb280-raise="([^"]+)"/g)].map(m => fakeBtn(m[1]));
        }
        return el.btns;
      }
      return [];
    },
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html; }, set(v) { el._html = String(v); el.btns = []; },
  });
  return el;
}

describe('v2.80 孤儿入口补挂（wb.js）', () => {
  it('绩效页涨薪：够格真涨 ¥500 并显示新月薪，不够格明说且工资不动', () => {
    const g = createGame();
    ev(g, 'seedTalent()');
    const ids = ev(g, `(() => {
      const ops = EMP.filter(e => e.dept === 'ops');
      ops.forEach(e => { e.perf = 60; });
      ops[0].perf = 95; ops[0].salary = 10000;
      ops[1].perf = 70; ops[1].salary = 8000;
      return [ops[0].id, ops[1].id, ops[0].name, ops[1].name];
    })()`);
    const el = fakeEl(); put(g, '__el', el);
    ev(g, `wbPerf(__el, DEPTS.find(d => d.id === 'ops'), deptX(DEPTS.find(d => d.id === 'ops')))`);
    expect(el.innerHTML).toContain('涨薪 ¥500');
    expect(el.innerHTML).toContain('¥10,000');
    const btns = el.querySelectorAll('[data-wb280-raise]');
    const hi = btns.find(b => b.dataset.wb280Raise === String(ids[0]));
    const lo = btns.find(b => b.dataset.wb280Raise === String(ids[1]));
    expect(hi).toBeTruthy(); expect(lo).toBeTruthy();
    lo.click();
    expect(ev(g, `EMP.find(e => e.id === ${ids[1]}).salary`)).toBe(8000);
    expect(el.msg.textContent).toContain('还没到 A');
    hi.click();
    expect(ev(g, `EMP.find(e => e.id === ${ids[0]}).salary`)).toBe(10500);
    expect(el.msg.textContent).toContain('¥10,000 → ¥10,500');
    expect(hi.disabled).toBe(true);
    hi.click();
    expect(ev(g, `EMP.find(e => e.id === ${ids[0]}).salary`)).toBe(10500);
  });

  it('品牌营销页：会员分层、久没来、正在跟进的人数真读；别的部门不摆', () => {
    const g = createGame();
    ev(g, `GAME.sel.memberBySeg = () => ({ office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 });
           GAME.sel.sleepCount = () => 1234; GAME.sel.churnCount = () => 56;`);
    const el = fakeEl(); put(g, '__el', el);
    ev(g, `wb280MemberCard(__el, { id: 'mkt' })`);
    expect(el.inserted.length).toBe(1);
    expect(el.inserted[0]).toContain('会员都是谁');
    expect(el.inserted[0]).toContain('上班族'); expect(el.inserted[0]).toContain('42%');
    expect(el.inserted[0]).toContain('1,234 人'); expect(el.inserted[0]).toContain('56 人');
    const el2 = fakeEl(); put(g, '__el2', el2);
    ev(g, `wb280MemberCard(__el2, { id: 'fin' })`);
    expect(el2.inserted.length).toBe(0);
  });

  it('审计页：风险读数真读，没数的明说还没数', () => {
    const g = createGame();
    ev(g, `GAME.sel.dbRiskReadings = () => ({
      foodSafety: { avg: 4.2, min: 3, count: 68, scale: 5, source: 'stars' },
      reputation: null,
      suppliers: { count: 20, avgRel: 76.4, minRel: 41 },
      rivals: { brands: 9, stores: 120 } });`);
    const el = fakeEl(); put(g, '__el', el);
    ev(g, `wb280RiskCard(__el, { id: 'aud' })`);
    expect(el.inserted.length).toBe(1);
    expect(el.inserted[0]).toContain('食安星级');
    expect(el.inserted[0]).toContain('平均 4.2 / 5，最低 3（68 家店）');
    expect(el.inserted[0]).toContain('顾客口碑'); expect(el.inserted[0]).toContain('还没数');
    expect(el.inserted[0]).toContain('共 20 家'); expect(el.inserted[0]).toContain('9 个品牌');
  });

  it('CEO 办公室：当众定下的目标真读，没定过明说', () => {
    const g = createGame();
    ev(g, `GAME.sel.annualGoals = () => [{ forYear: 2027, revenueTarget: 50000000, storeTarget: 80, reviewedDay: null, verdict: null }]`);
    const el = fakeEl(); put(g, '__el', el);
    ev(g, `wb280GoalCard(__el, { id: 'ceo' })`);
    expect(el.inserted.length).toBe(1);
    expect(el.inserted[0]).toContain('2027 年：营收 ¥50,000,000，门店达到 80 家');
    expect(el.inserted[0]).toContain('还没到复盘的时候');
    ev(g, `GAME.sel.annualGoals = () => []`);
    const el2 = fakeEl(); put(g, '__el2', el2);
    ev(g, `wb280GoalCard(__el2, { id: 'ceo' })`);
    expect(el2.inserted[0]).toContain('还没当众定过明年的目标');
  });

  it('接线在 wb.js 里、新增文案无架构词', () => {
    const src = fs.readFileSync(path.join(SB, 'wb.js'), 'utf8');
    for (const s of ['GAME.mut.employees.raise', 'GAME.sel.memberBySeg', 'GAME.sel.sleepCount',
      'GAME.sel.churnCount', 'GAME.sel.dbRiskReadings', 'GAME.sel.annualGoals']) {
      expect(src).toContain(s);
    }
    const block = src.slice(src.indexOf('v2.80 入口盘点补挂'), src.indexOf('function wbOrg'));
    for (const w of ['架构', '引擎', '状态机', '模型口径', '工作台皮肤', '指挥中心', 'GOAP', 'LLM']) {
      expect(block).not.toContain(w);
    }
  });
});
