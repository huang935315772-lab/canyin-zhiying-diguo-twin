import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
const r = await p.evaluate(() => {
  enrichEMP();
  const prob = { store: { name: '天河城店' }, pct: 18 };
  const c = EMP.filter(x => x.dept === 'ops' && /区域经理/.test(x.slot)).sort((x, y) => x.ability - y.ability)[0];
  const plan = decideAndAct(c, prob);
  const log = [];
  for (let i = 0; i < 6; i++) { gDay++; advancePlans(); log.push(plan.status + ':' + plan.ix); }
  const leadPlan = LIFE.plans.find(x => x.title && x.title.indexOf('接手处理') === 0);
  return { cMgr: c.name, cAb: c.ability, kind: plan.kind, log, leadPlan: leadPlan ? { owner: empName(leadPlan.owner), kind: leadPlan.kind, status: leadPlan.status } : null, feedKinds: LIFE.feed.slice(0, 4).map(f => f.kind + '|' + f.text.slice(0, 26)) };
});
console.log(JSON.stringify(r, null, 1));
console.log('errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
