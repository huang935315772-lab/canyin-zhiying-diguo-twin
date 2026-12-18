/* twin v3.70 · 总部分组查看（hqsplit370.js）第一步。
 * 总部总览长页页顶摆分组条：全部 / 经营门店 / 财务税务 /
 * 合规监管 / 人事组织 / 街坊生活，点哪一摊只摆哪一摊的
 * 卡、点全部全回来，每摊写清几张、正在看的带字标明；
 * 归类先认 secHQ 各 Box 容器名、再认标题，认不出的卡
 * 与总部概览、部门名单一直摆着不误藏；只看不改账、不
 * 落存档键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

function fresh() {
  const g = createGameWithNewMods();
  load(g, 'hqsplit370.js');
  return g;
}
/* 假卡：有容器名、标题与正文，摆法照真卡的样子。 */
function card(id, title, extra = {}) {
  return {
    id, tagName: 'DIV', style: {}, children: [{}],
    textContent: title + ' 正文', innerHTML: '<div></div>',
    querySelector: sel => (sel === 'h4' ? { textContent: title } : null),
    ...extra,
  };
}
function sampleRoot() {
  const summary = card('', '行无疆总部', {
    querySelector: sel => (sel === 'h4'
      ? { textContent: '行无疆总部' }
      : (sel === '#hqDecorBtn' ? {} : null)),
  });
  const dept = card('', '部门名单', {
    style: { display: 'flex' },
    querySelector: sel => (sel === '#deptTbl' ? {} : null),
  });
  const empty = {
    id: 'wealth368Box', tagName: 'DIV', style: {}, children: [],
    textContent: '', innerHTML: '', querySelector: () => null,
  };
  const kids = [
    summary, dept,
    card('utility354Box', '门店水电账单'),
    card('supply356Box', '门店采购单'),
    card('marketing368Box', '这回活动值不值'),
    card('cost354Box', '门店成本结构'),
    card('tax363Box', '集团税务台账'),
    card('compliance360Box', '门店合规与风险'),
    card('reg366Box', '市场监管自主巡查'),
    card('employee362Box', '门店员工运营'),
    card('residents368Box', '街坊一周的日子'),
    card('family367Box', '一起过日子'),
    card('', '晨间简报'), // 无容器名、标题也认不出：一直摆着
    empty, // 空盒子不算一张卡
  ];
  return { root: { children: kids }, kids, summary, dept, empty };
}

test('分组映射：secHQ 已知容器名逐个归对摊', () => {
  const g = fresh();
  const known = {
    utility354Box: 'ops', utility354ListBox: 'ops',
    supply356Box: 'ops', inv358Box: 'ops', equip359Box: 'ops',
    causal360Box: 'ops', causal362Box: 'ops', causal364Box: 'ops',
    causal366Box: 'ops', marketing368Box: 'ops',
    cost354Box: 'fin', unitecon355Box: 'fin', funds363Box: 'fin',
    tax363Box: 'fin', tax367Box: 'fin',
    compliance360Box: 'reg', reg364Box: 'reg', reg366Box: 'reg',
    causal367Box: 'reg',
    employee362Box: 'people',
    causal363Box: 'life', family367Box: 'life',
    residents368Box: 'life', wealth368Box: 'life',
  };
  for (const [id, group] of Object.entries(known)) {
    expect(ev(g, `hqsplit370GroupOf(${JSON.stringify(id)}, '')`)).toBe(group);
  }
  // 容器名大小写与尾巴有无都不怕
  expect(ev(g, "hqsplit370GroupOf('Tax363', '')")).toBe('fin');
  // 以后新卡按容器名前缀也能认
  expect(ev(g, "hqsplit370GroupOf('tax999Box', '')")).toBe('fin');
  expect(ev(g, "hqsplit370GroupOf('reg999Box', '')")).toBe('reg');
  expect(ev(g, "hqsplit370GroupOf('org999Box', '')")).toBe('people');
  expect(ev(g, "hqsplit370GroupOf('residents999Box', '')")).toBe('life');
  expect(ev(g, "hqsplit370GroupOf('supply999Box', '')")).toBe('ops');
});

test('分组映射：无容器名按标题认摊，认不出与要紧卡一直摆着', () => {
  const g = fresh();
  const byTitle = [
    ['门店合规与风险', 'reg'],
    ['食安这件事怎么传到账上', 'reg'], // 不被账字带去财务
    ['市场监管自主巡查', 'reg'],
    ['门店资金结算', 'fin'],
    ['申报对账', 'fin'],
    ['门店员工运营', 'people'], // 不被门店二字带走
    ['组织编制与汇报', 'people'],
    ['街坊的钱怎么传到店里', 'life'],
    ['个人与财富中心', 'life'],
    ['这场天气怎么传到店里', 'ops'],
    ['门店采购单', 'ops'],
    ['晨间简报', 'other'],
    ['行无疆总部', 'other'],
    ['', 'other'],
  ];
  for (const [title, group] of byTitle) {
    expect(ev(g, `hqsplit370GroupOf('', ${JSON.stringify(title)})`)).toBe(group);
  }
  expect(ev(g, "hqsplit370GroupOf('deptTbl', '部门名单')")).toBe('other');
  expect(ev(g, "hqsplit370GroupOf('v365Dir', '')")).toBe('other');
  expect(ev(g, 'hqsplit370GroupOf(null, null)')).toBe('other');
  expect(J(g, 'hqsplit370Groups()').map(x => x.label))
    .toEqual(['全部', '经营门店', '财务税务', '合规监管', '人事组织', '街坊生活']);
});

test('apply 显示隐藏计数：只摆这一摊，没归类与要紧卡不误藏，空盒不计数', () => {
  const g = fresh();
  const { root, kids, summary, dept, empty } = sampleRoot();
  put(g, '__root', root);
  expect(J(g, 'hqsplit370Counts(__root)'))
    .toEqual({ all: 13, ops: 3, fin: 2, reg: 2, people: 1, life: 2, other: 3 });

  const r = J(g, "hqsplit370Apply(__root, 'fin')");
  expect(r).toMatchObject({ group: 'fin', shown: 5, hidden: 8, total: 13 });
  expect(r.counts).toEqual(
    { all: 13, ops: 3, fin: 2, reg: 2, people: 1, life: 2, other: 3 });
  const disp = id => kids.find(k => k.id === id).style.display;
  expect(disp('cost354Box')).toBe('');
  expect(disp('tax363Box')).toBe('');
  expect(disp('utility354Box')).toBe('none');
  expect(disp('employee362Box')).toBe('none');
  expect(summary.style.display).toBe(''); // 总部概览不藏
  expect(dept.style.display).toBe('flex'); // 部门名单不藏、原样
  expect(kids[12].style.display).toBe(''); // 认不出的卡不藏
  expect(empty.style.display).toBeUndefined(); // 空盒子不摆弄

  const r2 = J(g, "hqsplit370Apply(__root, 'people')");
  expect(r2).toMatchObject({ group: 'people', shown: 4, hidden: 9 });
  expect(disp('employee362Box')).toBe('');
  expect(disp('tax363Box')).toBe('none');
});

test('全部恢复：点全部每张卡原样回来，认不出的摊名也当全部', () => {
  const g = fresh();
  const { root, kids, dept } = sampleRoot();
  put(g, '__root', root);
  J(g, "hqsplit370Apply(__root, 'reg')");
  expect(kids.filter(k => k.style.display === 'none')).toHaveLength(8);
  const r = J(g, "hqsplit370Apply(__root, 'all')");
  expect(r).toMatchObject({ group: 'all', shown: 13, hidden: 0, total: 13 });
  expect(kids.filter(k => k.style.display === 'none')).toHaveLength(0);
  expect(dept.style.display).toBe('flex'); // 原先的摆法恢复，不是清空
  const r2 = J(g, "hqsplit370Apply(__root, 'moon')");
  expect(r2).toMatchObject({ group: 'all', shown: 13, hidden: 0 });
  // 空页也不报错
  put(g, '__empty', { children: [] });
  expect(J(g, "hqsplit370Apply(__empty, 'ops')"))
    .toMatchObject({ shown: 0, hidden: 0, total: 0 });
});

test('分组条样子：每摊写清几张、正在看带字、按钮够大不挤不压', () => {
  const g = fresh();
  const html = ev(g, `hqsplit370BarHTML(
    { all: 56, ops: 20, fin: 12, reg: 8, people: 9, life: 4, other: 3 },
    'fin')`);
  expect(html).toContain('全部 · 56 张');
  expect(html).toContain('经营门店 · 20 张');
  expect(html).toContain('财务税务 · 12 张 · 正在看');
  expect(html).toContain('合规监管 · 8 张');
  expect(html).toContain('人事组织 · 9 张');
  expect(html).toContain('街坊生活 · 4 张');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('min-width:44px');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('max-width:100%');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('backdrop-filter:blur(10px)'); // 深玻璃面板
  expect(html).toContain('不会藏起来');
});

test('挂载与点击：分组条摆到页顶，点摊只摆那摊，再点全部都回来', () => {
  const g = fresh();
  ev(g, `
    var __mkBtn = function (grp) {
      return { attrs: { 'data-hqsplit370-group': grp },
        getAttribute: function (k) { return this.attrs[k]; },
        addEventListener: function (evName, fn) { this._click = fn; } };
    };
    var __mkEl = function () {
      var el = { id: '', style: {}, children: [], _html: '', _btns: [],
        textContent: '',
        appendChild: function (c) {
          this.children.push(c); this.firstChild = this.children[0];
          return c;
        },
        insertBefore: function (c, ref) {
          var i = this.children.indexOf(ref);
          this.children.splice(i < 0 ? 0 : i, 0, c);
          this.firstChild = this.children[0];
          return c;
        },
        querySelector: function (sel) {
          if (sel === '#hqsplit370Bar') {
            for (var i = 0; i < this.children.length; i++) {
              if (this.children[i].id === 'hqsplit370Bar') {
                return this.children[i];
              }
            }
          }
          return null;
        },
        querySelectorAll: function (sel) {
          if (sel.indexOf('data-hqsplit370-group') < 0) return [];
          var out = [], m, re = /data-hqsplit370-group="([a-z]+)"/g;
          while ((m = re.exec(this._html))) out.push(__mkBtn(m[1]));
          this._btns = out;
          return out;
        } };
      Object.defineProperty(el, 'innerHTML', {
        get: function () { return this._html; },
        set: function (v) { this._html = String(v); } });
      return el;
    };
    var __mkCard = function (id, title) {
      var el = __mkEl();
      el.id = id;
      el.textContent = title + ' 正文';
      el.innerHTML = '<div></div>';
      el.querySelector = function (sel) {
        return sel === 'h4' ? { textContent: title } : null;
      };
      return el;
    };
    document.createElement = function () { return __mkEl(); };
    var __B = __mkEl();
    __B.appendChild(__mkCard('', '行无疆总部'));
    __B.appendChild(__mkCard('utility354Box', '门店水电账单'));
    __B.appendChild(__mkCard('tax363Box', '集团税务台账'));
    __B.appendChild(__mkCard('funds363Box', '门店资金结算'));
    __B.appendChild(__mkCard('reg366Box', '市场监管自主巡查'));
    __B.appendChild(__mkCard('employee362Box', '门店员工运营'));
    __B.appendChild(__mkCard('residents368Box', '街坊一周的日子'));
    var __mounted = hqsplit370Mount(__B);
    var __bar = __B.children[0];
    var __click = function (grp) {
      var b = __bar._btns.filter(function (x) {
        return x.attrs['data-hqsplit370-group'] === grp;
      })[0];
      b._click();
    };
    var __disp = function (id) {
      var c = __B.children.filter(function (x) { return x.id === id; })[0];
      return c.style.display || '';
    };`);
  expect(ev(g, '__mounted')).toBe(true);
  expect(ev(g, '__bar.id')).toBe('hqsplit370Bar'); // 摆在页顶
  expect(ev(g, '__bar.innerHTML')).toContain('全部 · 7 张 · 正在看');
  expect(ev(g, '__bar.innerHTML')).toContain('财务税务 · 2 张');
  // 重复挂载不摆第二条
  expect(ev(g, 'hqsplit370Mount(__B)')).toBe(false);
  expect(ev(g, '__B.children.length')).toBe(8);
  ev(g, "__click('fin')");
  expect(ev(g, "__disp('tax363Box')")).toBe('');
  expect(ev(g, "__disp('funds363Box')")).toBe('');
  expect(ev(g, "__disp('utility354Box')")).toBe('none');
  expect(ev(g, "__disp('employee362Box')")).toBe('none');
  expect(ev(g, "__disp('')")).toBe(''); // 总部概览一直摆着
  expect(ev(g, '__bar.innerHTML')).toContain('财务税务 · 2 张 · 正在看');
  ev(g, "__click('all')");
  expect(ev(g, "__disp('utility354Box')")).toBe('');
  expect(ev(g, "__disp('residents368Box')")).toBe('');
  expect(ev(g, '__bar.innerHTML')).toContain('全部 · 7 张 · 正在看');
});

test('只看不落键：挂载点摊来回切换，游戏状态一字不变', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 500000;');
  const before = ev(g, 'JSON.stringify(GAME.state)');
  const { root } = sampleRoot();
  put(g, '__root', root);
  J(g, "hqsplit370Apply(__root, 'ops')");
  J(g, "hqsplit370Apply(__root, 'life')");
  J(g, "hqsplit370Apply(__root, 'all')");
  ev(g, 'hqsplit370BarHTML(hqsplit370Counts(__root), "reg")');
  const after = ev(g, 'JSON.stringify(GAME.state)');
  expect(after).toBe(before);
  expect(after).not.toContain('hqsplit370');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
});

test('文案只写游戏世界的事：分组条无实现说法，文件头尾标记齐全', () => {
  const g = fresh();
  const msgs = [
    ev(g, `hqsplit370BarHTML(
      { all: 7, ops: 1, fin: 2, reg: 1, people: 1, life: 1, other: 1 },
      'all')`),
    JSON.stringify(J(g, 'hqsplit370Groups()')),
  ];
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却', '架构', '皮肤'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const src = fs.readFileSync(path.join(SB, 'hqsplit370.js'), 'utf8');
  expect(src.startsWith(
    '/* ================= 总部分组查看（sandbox/hqsplit370.js）v3.70 ================='))
    .toBe(true);
  expect(src.trimEnd().endsWith(
    '/* ================= 总部分组查看结束 v3.70 ================= */'))
    .toBe(true);
  expect(src).toContain('hqsplit370Mount(B)');
});

test('登记后只对齐张数：原地改字不重摆整条，后添的钮不被冲掉', () => {
  const g = fresh();
  const mkBtn = grp => ({
    attrs: { 'data-hqsplit370-group': grp }, textContent: '旧张数',
    getAttribute(k) { return this.attrs[k]; },
    setAttribute(k, v) { this.attrs[k] = v; },
  });
  const btns = ['all', 'ops', 'fin'].map(mkBtn);
  const extraBtn = { textContent: '后来添的钮' };
  const bar = { id: 'hqsplit370Bar', tagName: 'DIV', style: {},
    children: [], textContent: '分组', innerHTML: '原样不动',
    querySelector: () => null,
    querySelectorAll: sel =>
      (sel.includes('data-hqsplit370-group') ? btns : []) };
  const root = { children: [bar,
      card('utility354Box', '门店水电账单'),
      card('tax363Box', '集团税务台账'),
      card('chain396aBox', '夜宵时段怎么传到账上')],
    querySelector: sel => (sel === '#hqsplit370Bar' ? bar : null) };
  put(g, '__root', root);
  // 登记补上前 chain396a 认不出摊；补登记后只对齐张数
  ev(g, "_hqsplit370Known.chain396a = 'ops'");
  expect(ev(g, 'hqsplit370RefreshCounts(__root)')).toBe(true);
  expect(btns[0].textContent).toBe('☰ 全部 · 3 张 · 正在看');
  expect(btns[0].attrs['aria-pressed']).toBe('true');
  expect(btns[1].textContent).toBe('▣ 经营门店 · 2 张');
  expect(btns[2].textContent).toBe('◆ 财务税务 · 1 张');
  expect(bar.innerHTML).toBe('原样不动'); // 不重摆整条
  expect(extraBtn.textContent).toBe('后来添的钮');
  expect(ev(g, 'hqsplit370RefreshCounts(null)')).toBe(false);
});
