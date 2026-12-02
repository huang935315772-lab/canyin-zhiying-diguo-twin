import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
const enrich = await p.evaluate(() => { enrichEMP(); const e = EMP[0]; return { hasPersona: !!e.persona, tags: e.persona.tags, edu: e.edu.lv + ' ' + e.edu.school, goal: e.goal, mood: e.mood, stress: e.stress, energy: e.energy, sat: e.satisfaction, rep: e.reputation, family: e.family, deposit: e.deposit, rels: e.rels.length, relTypes: [...new Set(e.rels.map(r => r.type))], mem: e.memory.length, mgrs: EMP.filter(x => x.level === '总监').length }; });
console.log('enrich:', JSON.stringify(enrich));
// A/B/C decision paths on the same store problem
const abc = await p.evaluate(() => {
  const prob = { store: { name: '天河城店' }, pct: 18 };
  const mk = ab => { const e = EMP.find(x => x.dept === 'ops' && /区域经理/.test(x.slot) && Math.abs(x.ability - ab) < 12); return e; };
  const res = {};
  const a = EMP.filter(x => x.dept === 'ops' && /区域经理/.test(x.slot)).sort((x, y) => y.ability - x.ability)[0];
  const c = EMP.filter(x => x.dept === 'ops' && /区域经理/.test(x.slot)).sort((x, y) => x.ability - y.ability)[0];
  const mid = EMP.filter(x => x.dept === 'ops' && /区域经理/.test(x.slot)).sort((x, y) => Math.abs(x.ability - 75) - Math.abs(y.ability - 75))[0];
  [[a, 'A'], [mid, 'B'], [c, 'C']].forEach(([m, k]) => { const plan = decideAndAct(m, prob); res[k] = { mgr: m.name, ab: m.ability, kind: plan.kind, steps: plan.steps.length, diag: !!plan.diag }; });
  return res;
});
console.log('ABC:', JSON.stringify(abc));
// advance the A plan to completion over days
const adv = await p.evaluate(() => { for (let i = 0; i < 8; i++) { gDay++; advancePlans(); } const pa = LIFE.plans.find(x => x.kind === 'A'); const pc = LIFE.plans.find(x => x.kind === 'C'); return { aStatus: pa.status, aIx: pa.ix, cStatus: pc.status, feed: LIFE.feed.length, tasks: XTASK.length, storeHealth: (BIZ.storesX.find(s => s.name === '天河城店') || {}).health }; });
console.log('advance:', JSON.stringify(adv));
// intent attrition
const att = await p.evaluate(() => { const e = EMP.find(x => x.level === '中级' && x.risk !== '高'); e.satisfaction = 18; e.stress = 92; e.reputation = 50; const intent = computeIntent(e); const before = EMP.length; lifeAttrition(); return { name: e.name, intent, before, after: EMP.length, gone: !EMP.find(x => x.id === e.id) }; });
console.log('intent:', JSON.stringify(att));
// eco tab + profile
await p.evaluate(() => document.querySelectorAll('#rail button')[5].click());
await p.waitForTimeout(1300);
await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[6].click());
await p.waitForTimeout(1300);
await p.screenshot({ path: '/tmp/eco.png', timeout: 60000 });
await p.evaluate(() => { const e = EMP.find(x => x.level === '总监' && x.dept === 'ops'); openProfile(e.id); });
await p.waitForTimeout(1200);
await p.screenshot({ path: '/tmp/profile.png', timeout: 60000 });
console.log('errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
