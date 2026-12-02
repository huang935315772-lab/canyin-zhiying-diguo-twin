import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
const seed = await p.evaluate(() => { seedTalent(); return { emp: EMP.length, depts: DEPTS.map(d => ({ id: d.id, hc: d.hc, staffed: deptStaffed(d.id), cap: d.cap, eff: deptEffLive(d), ab: deptAvgAbility(d), wl: deptAvgWorkload(d), at: deptAttrition(d), cost: deptLaborCost(d) })), highRisk: EMP.filter(e => e.risk === '高').length, midRisk: EMP.filter(e => e.risk === '中').length, mgrs: EMP.filter(e => e.level === '总监' || e.level === '副总监').length, collab: deptCollabIdx(DEPTS[1]), succ: succession(DEPTS[1]) }; });
console.log(JSON.stringify(seed, null, 1));
await p.evaluate(() => document.querySelectorAll('#rail button')[5].click());
await p.waitForTimeout(1500);
await p.screenshot({ path: '/tmp/hr-overview.png', timeout: 60000 });
// roster tab
await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[1].click());
await p.waitForTimeout(1500);
await p.screenshot({ path: '/tmp/hr-roster.png', timeout: 60000 });
// expand flow: ops dept expand +2 via approval
const exp = await p.evaluate(() => { seedAppr(); const d = deptById('ops'); const hc0 = d.hc; const ap = newAppr('招聘申请', d.name, leadName(d), 204000, d.name + '扩编 2 人', '新增2个编制，年度人力成本约 ¥204,000，需招聘2人'); ap.expand = { deptId: 'ops', n: 2 }; let g = 0; while (ap.status === '待审批' && g++ < 5) apprAct(ap.id, 'approve', '同意'); execAppr(ap.id); return { hc0, hc1: d.hc, cap: d.cap, status: ap.status, cand: BIZ.cand['投递'].length }; });
console.log('expand:', JSON.stringify(exp));
// raise flow: pick a high-risk emp, raise 10%
const raise = await p.evaluate(() => { const e = EMP.find(x => x.risk === '高'); const amt = Math.round(e.salary * 0.1); const ap = newAppr('薪资调整', deptById(e.dept).name, leadName(deptById(e.dept)), amt * 12, '薪资调整：' + e.name + ' 加薪 10%', '挽留'); ap.empId = e.id; ap.raiseAmt = amt; let g = 0; while (ap.status === '待审批' && g++ < 5) apprAct(ap.id, 'approve', '同意'); execAppr(ap.id); const after = EMP.find(x => x.id === e.id); return { name: e.name, sal0: e.salary - amt, sal1: after.salary, risk: after.risk, status: ap.status }; });
console.log('raise:', JSON.stringify(raise));
// attrition tick at day 240
const att = await p.evaluate(() => { const before = EMP.length; gDay = 240; talentTick(); return { before, after: EMP.length, flows: XFLOWS.filter(f => f.kind === '离职').length }; });
console.log('attrition:', JSON.stringify(att));
console.log('errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
