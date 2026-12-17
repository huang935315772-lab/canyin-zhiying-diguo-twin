/* twin v3.30 组织组 · 高管团队（org-exec-ops.js）：
 * 十二中心负责人属性确定性生成与现有负责人衔接、待任命
 * 不编人、老板调风格/送培训真扣钱带冷却、办事快慢单一
 * 出口封顶、开局零变化、拒绝零副作用、读档清洗。
 * 集成时已搬入 tests/unit 改 vitest 跑。 */
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { runInContext, createContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'org-exec-ops.js'), 'utf8');

const DEPTS_STUB = [
  { id: 'ceo', name: 'CEO 办公室', lead: '林静姝 · 董事会秘书', hc: 8, budget: 42, eff: 96 },
  { id: 'ops', name: '运营管理中心', lead: '王建国 · 运营总监', hc: 46, budget: 182, eff: 92 },
  { id: 'scm', name: '供应链中心', lead: '赵天宇 · 供应链总监', hc: 28, budget: 264, eff: 88 },
  { id: 'mkt', name: '品牌营销中心', lead: '孙悦 · 品牌总监', hc: 22, budget: 220, eff: 90 },
  { id: 'fin', name: '财务管理中心', lead: '郑会计 · 财务总监', hc: 14, budget: 86, eff: 95 },
  { id: 'hr', name: '人力资源中心', lead: '林小梅 · HR 总监', hc: 11, budget: 64, eff: 89 },
  { id: 'it', name: '信息技术中心', lead: '陈工 · 技术总监', hc: 9, budget: 118, eff: 87 },
  { id: 'exp', name: '拓展建设中心', lead: '刘志强 · 拓展总监', hc: 12, budget: 310, eff: 90 },
  { id: 'qa', name: '质量安全中心', lead: '周敏 · 品控总监', hc: 10, budget: 58, eff: 93 },
  { id: 'law', name: '法务合规中心', lead: '吴律师 · 法务总监', hc: 6, budget: 48, eff: 94 },
  { id: 'aud', name: '审计风控中心', lead: '郑丽娟 · 审计总监（独立汇报董事会）', hc: 7, budget: 52, eff: 95 },
  { id: 'str', name: '战略数据中心', lead: '数据总监 · 沈亦舟', hc: 12, budget: 96, eff: 91 },
  { id: 'cs', name: '客户服务中心', lead: '客服总监 · 何晓彤', hc: 18, budget: 72, eff: 88 },
  { id: 'dlv', name: '配送管理中心', lead: '周建军 · 配送总监', hc: 16, budget: 96, eff: 89 },
];

function fresh(opts = {}) {
  const spends = [], feeds = [];
  const ctx = {
    console,
    DEPTS: JSON.parse(JSON.stringify(DEPTS_STUB)),
    EMP: opts.emp || null,
    feedAdd: (dept, who, text, tag) => feeds.push({ dept, who, text, tag }),
    GAME: {
      state: {
        time: { day: opts.day ?? 214 },
        money: { cash: opts.cash ?? 1000000 },
        cross: { proj: null, meet: null, reg: null, arch: null, task: null, warn: null },
      },
      mut: { money: { spend(amount, why, meta) {
        if (opts.spendFails) return false;
        if (ctx.GAME.state.money.cash < amount) return false;
        ctx.GAME.state.money.cash -= amount;
        spends.push({ amount, why, meta });
        return true;
      } } },
    },
  };
  if (opts.gateBlocks) {
    ctx.governanceMajorExecuteGate = () => ({ needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
    ctx.governanceMajorGateRollback = () => { ctx._rolledBack = true; };
  }
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'org-exec-ops.js' });
  const ev = (code) => runInContext(code, ctx);
  const J = (code) => JSON.parse(ev(`JSON.stringify(${code})`));
  return { ctx, ev, J, spends, feeds };
}
const stateJSON = (g) => JSON.stringify(g.ctx.GAME.state);
const RANK = { conservative: 0, steady: 1, aggressive: 2 };
const BY_RANK = ['conservative', 'steady', 'aggressive'];
function oneStepTarget(exec, dir = 1) {
  const r = RANK[exec.style];
  const t = r + dir >= 0 && r + dir <= 2 ? r + dir : r - dir;
  return BY_RANK[t];
}

test('十二中心负责人齐全：十位在任读原账，研发与行政待任命不编人', () => {
  const g = fresh();
  const list = g.J('orgExecList()');
  assert.equal(list.length, 12);
  const byId = Object.fromEntries(list.map((e) => [e.centerId, e]));
  assert.equal(byId.ops.name, '王建国');
  assert.equal(byId.ops.title, '运营总监');
  assert.equal(byId.president.name, '林静姝');
  assert.equal(byId.invest.name, '刘志强'); // 拓展建设→投资发展，仍是原负责人
  assert.equal(byId.aud.name, '郑丽娟');
  for (const id of ['rnd', 'adm']) {
    assert.equal(byId[id].vacant, true);
    assert.equal(byId[id].name, null);
    assert.equal(byId[id].professional, null);
    assert.equal(byId[id].status, '待任命');
    assert.equal(byId[id].factor, 1);
  }
  const seated = list.filter((e) => !e.vacant);
  assert.equal(seated.length, 10);
  for (const e of seated) {
    assert.ok(e.professional >= 55 && e.professional <= 98, e.centerId + ' 专业');
    assert.ok(e.management >= 55 && e.management <= 96, e.centerId + ' 管理');
    assert.ok(e.experienceYears >= 3 && e.experienceYears <= 30, e.centerId + ' 经验');
    assert.ok(e.integrity >= 75 && e.integrity <= 99, e.centerId + ' 诚信');
    assert.ok(BY_RANK.includes(e.style));
    assert.equal(e.status, '在职');
    assert.equal(e.termEndDay - e.termStartDay, 1095); // 一届三年
    assert.match(e.termEndTxt, /^\d{4}年\d{1,2}月\d{1,2}日$/);
  }
  // 诚信底子：审计最高、法务财务次之
  assert.ok(byId.aud.integrity >= 88);
  assert.ok(byId.law.integrity >= 86);
  assert.ok(byId.fin.integrity >= 85);
});

test('确定性生成：同一个人每次打开同一副样子，换一局也一样', () => {
  const a = fresh().J('orgExecList()');
  const b = fresh().J('orgExecList()');
  assert.deepEqual(a, b);
});

test('与总部名册衔接：专业与经验对上本人那一行', () => {
  const g = fresh({ emp: [
    { name: '王建国', dept: 'ops', level: '总监', ability: 91, yrs: 14, perf: 88 },
    { name: '别人', dept: 'ops', level: '经理', ability: 60, yrs: 4, perf: 70 },
  ] });
  const ops = g.J("orgExecOf('ops')");
  assert.equal(ops.professional, 91);
  assert.equal(ops.experienceYears, 14);
  assert.ok(ops.management >= 55 && ops.management <= 96);
});

test('开局零变化：没动过系数恒一，只看不落键', () => {
  const g = fresh();
  const before = stateJSON(g);
  const list = g.J('orgExecList()');
  for (const e of list) assert.equal(g.ev(`orgExecSpeedFactor('${e.centerId}')`), 1);
  assert.equal(g.ev('orgExecSupervisionFactor()'), 1);
  assert.equal(g.ev("orgExecSpeedFactor('dlv')"), 1); // 原部门 id 也认
  assert.equal(g.ev("orgExecSpeedFactor('不存在')"), 1);
  g.J('orgExecView()'); g.ev('orgExecCardHTML()'); g.J('orgExecKpis()');
  assert.equal(stateJSON(g), before);
  assert.equal(g.ctx.GAME.state.cross.orgexec330, undefined);
});

test('调风格真扣钱：挪一档办事快慢随之变，台账与动态都记', () => {
  const g = fresh();
  const ops = g.J("orgExecOf('ops')");
  const target = oneStepTarget(ops, 1);
  const dir = RANK[target] - RANK[ops.style];
  const res = g.J(`orgExecAdjustStyle('ops', '${target}')`);
  assert.equal(res.ok, true);
  assert.equal(res.cost, 3000);
  assert.equal(g.ctx.GAME.state.money.cash, 1000000 - 3000);
  assert.equal(g.spends.length, 1);
  assert.equal(g.spends[0].meta.acct, 'labor');
  assert.equal(res.factor, Math.round((1 + dir * 0.012) * 10000) / 10000);
  assert.equal(g.ev('orgExecSupervisionFactor()'), res.factor); // 督导快慢同一个数
  assert.equal(g.J("orgExecOf('ops')").style, target);
  assert.ok(g.ctx.GAME.state.cross.orgexec330);
  assert.equal(g.feeds.length, 1);
  assert.match(res.msg, /王建国/);
  assert.match(res.msg, /¥3,000/);
});

test('送培训真扣钱：管理能力涨两分，办事跟着快一点', () => {
  const g = fresh();
  const before = g.J("orgExecOf('ops')");
  const res = g.J("orgExecTrain('ops')");
  assert.equal(res.ok, true);
  assert.equal(res.cost, 12000);
  assert.equal(res.management, before.management + 2);
  assert.equal(res.factor, 1.005);
  assert.equal(g.ev('orgExecSupervisionFactor()'), 1.005);
  assert.equal(g.ctx.GAME.state.money.cash, 1000000 - 12000);
});

test('冷却：老板七天办一件，同一人调风格三十天、培训九十天', () => {
  const g = fresh();
  const ops = g.J("orgExecOf('ops')");
  assert.equal(g.J(`orgExecAdjustStyle('ops', '${oneStepTarget(ops)}')`).ok, true);
  // 立刻办下一件（换人也不行）：拒绝且不扣钱
  const snap = stateJSON(g);
  const blocked = g.J("orgExecTrain('fin')");
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'cooldown');
  assert.equal(stateJSON(g), snap);
  // 七天后可办别人；但同一人调风格三十天内不行
  g.ctx.GAME.state.time.day += 7;
  assert.equal(g.J("orgExecTrain('fin')").ok, true);
  g.ctx.GAME.state.time.day += 7;
  const ops2 = g.J("orgExecOf('ops')");
  const again = g.J(`orgExecAdjustStyle('ops', '${oneStepTarget(ops2, -1)}')`);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'cooldown');
  // 培训同一人九十天内不行（fin 第 221 天培训，第 228 天再送）
  const retrain = g.J("orgExecTrain('fin')");
  assert.equal(retrain.ok, false);
  assert.equal(retrain.reason, 'cooldown');
  // 满九十天后可以再送
  g.ctx.GAME.state.time.day = 221 + 90;
  assert.equal(g.J("orgExecTrain('fin')").ok, true);
});

test('拒绝零副作用：跳档、同档、待任命、查无此人、现金不够、扣款失败、大额门', () => {
  // 跳两档 / 同档 / 待任命 / 查无此人
  let g = fresh();
  const list = g.J('orgExecList()');
  const extreme = list.find((e) => !e.vacant && e.style !== 'steady');
  assert.ok(extreme, '应有保守或激进的负责人可测跳档');
  let snap = stateJSON(g);
  const jump = g.J(`orgExecAdjustStyle('${extreme.centerId}', '${extreme.style === 'conservative' ? 'aggressive' : 'conservative'}')`);
  assert.equal(jump.ok, false); assert.equal(jump.reason, 'step');
  const same = g.J(`orgExecAdjustStyle('${extreme.centerId}', '${extreme.style}')`);
  assert.equal(same.ok, false); assert.equal(same.reason, 'same');
  assert.equal(g.J("orgExecTrain('rnd')").reason, 'vacant');
  assert.equal(g.J("orgExecAdjustStyle('adm', 'steady')").reason, 'vacant');
  assert.equal(g.J("orgExecTrain('不存在')").ok, false);
  assert.equal(g.J("orgExecAdjustStyle('ops', '随便')").ok, false);
  assert.equal(stateJSON(g), snap);
  assert.equal(g.spends.length, 0);
  // 现金不够
  g = fresh({ cash: 100 });
  snap = stateJSON(g);
  const poor = g.J("orgExecTrain('ops')");
  assert.equal(poor.ok, false); assert.equal(poor.reason, 'cash');
  assert.equal(stateJSON(g), snap);
  // 扣款通道失败
  g = fresh({ spendFails: true });
  snap = stateJSON(g);
  assert.equal(g.J("orgExecTrain('ops')").ok, false);
  assert.equal(stateJSON(g), snap);
  assert.equal(g.ctx.GAME.state.cross.orgexec330, undefined);
  // 大额聚合门拦下
  g = fresh({ gateBlocks: true });
  snap = stateJSON(g);
  const gated = g.J("orgExecTrain('ops')");
  assert.equal(gated.ok, false); assert.equal(gated.reason, 'gate');
  assert.equal(stateJSON(g), snap);
  assert.equal(g.spends.length, 0);
});

test('办事快慢封顶正负百分之三，培训到顶不再收钱', () => {
  const g = fresh();
  // 坏档把加成写满：风格两档差 + 培训加成封顶后仍只到 +3%
  g.ev(`orgExecRestore({ v: 1, lastActionDay: null, execs: {
    ops: { style: 'aggressive', baseStyle: 'conservative', mgmtBonus: 999, styleCount: 2, trainCount: 9 },
    fin: { style: 'conservative', baseStyle: 'aggressive', mgmtBonus: 0, styleCount: 2, trainCount: 0 },
  }, stats: {}, log: [] })`);
  assert.equal(g.ev("orgExecSpeedFactor('ops')"), 1.03);
  assert.equal(g.ev("orgExecSpeedFactor('fin')"), 0.976);
  assert.equal(g.J("orgExecOf('ops')").management, 98); // 管理封顶
  const snap = stateJSON(g);
  const capped = g.J("orgExecTrain('ops')");
  assert.equal(capped.ok, false); assert.equal(capped.reason, 'cap');
  assert.equal(stateJSON(g), snap);
});

test('读档清洗：旧档删残留、坏值收回界内、只看不改原账', () => {
  const g = fresh();
  g.J("orgExecTrain('ops')");
  assert.ok(g.ctx.GAME.state.cross.orgexec330);
  g.ev('orgExecRestore(undefined)');
  assert.equal(g.ctx.GAME.state.cross.orgexec330, undefined);
  assert.equal(g.ev('orgExecSupervisionFactor()'), 1);
  // 坏档：未知中心、待任命中心、坏风格、原型键都进不来
  g.ev(`orgExecRestore(JSON.parse('{"v":1,"execs":{"__proto__":{"style":"aggressive","baseStyle":"steady"},"rnd":{"style":"aggressive","baseStyle":"steady"},"hr":{"style":"乱写","baseStyle":"steady"},"ops":{"style":"aggressive","baseStyle":"steady","mgmtBonus":-5,"lastTrainDay":99999}},"stats":{"trainings":999999},"log":"x"}'))`);
  const st = g.ctx.GAME.state.cross.orgexec330;
  assert.deepEqual(Object.keys(st.execs), ['ops']);
  assert.equal(st.execs.ops.mgmtBonus, 0);
  assert.equal(st.execs.ops.lastTrainDay, 214); // 未来日子收回今天
  assert.equal({}.polluted, undefined);
  // 只看不改原账：塞一份未清洗的进去，看完原样还在
  g.ctx.GAME.state.cross.orgexec330 = { v: 1, execs: { ops: { style: 'aggressive', baseStyle: 'steady', mgmtBonus: 999 } }, stats: {}, log: [] };
  const rawBefore = JSON.stringify(g.ctx.GAME.state.cross.orgexec330);
  g.J('orgExecView()');
  assert.equal(JSON.stringify(g.ctx.GAME.state.cross.orgexec330), rawBefore);
});

test('卡片文案只写游戏世界：人名风格任期都在，无实现说法', () => {
  const g = fresh();
  const html = g.ev('orgExecCardHTML()');
  assert.match(html, /高管团队/);
  assert.match(html, /王建国/);
  assert.match(html, /待任命/);
  assert.match(html, /保守|稳健|激进/);
  assert.match(html, /任期到 \d{4}年/);
  assert.match(html, /data-oe-train="ops"/);
  assert.match(html, /data-oe-style="ops:/);
  for (const banned of ['引擎', '模型', '状态机', 'LLM', '系数', '工作台皮肤', '种子']) {
    assert.ok(!html.includes(banned), '文案不应出现：' + banned);
  }
});
