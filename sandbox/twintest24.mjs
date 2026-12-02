import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 130)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
await p.evaluate(() => document.querySelectorAll('#rail button')[3].click());
await p.waitForTimeout(1300);
await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[3].click());
await p.waitForTimeout(1300);
await p.evaluate(() => document.querySelector('[data-sys="proj"]').click());
await p.waitForTimeout(1400);
await p.screenshot({ path: '/tmp/pj-list.png', timeout: 60000 });
// create a new store project: 深圳海岸城 2 店, 2 stores
await p.evaluate(() => { document.getElementById('npName').value = '深圳海岸城 2 店建设'; document.getElementById('npCnt').value = 2; document.getElementById('npAdd').click(); });
await p.waitForTimeout(1000);
const c1 = await p.evaluate(() => { const pr = XPROJ2[0]; return { name: pr.name, tasks: pr.tasks.length, depts: [...new Set(pr.tasks.map(t => t.dept))], budget: pr.budget, members: pr.members.length }; });
console.log('created:', JSON.stringify(c1));
await p.evaluate(() => document.querySelector('[data-open]').click());
await p.waitForTimeout(1300);
await p.screenshot({ path: '/tmp/pj-detail.png', timeout: 60000 });
// expense >= 50000 -> linked payment approval
await p.evaluate(() => document.querySelector('[data-ptab="1"]').click());
await p.waitForTimeout(900);
await p.evaluate(() => { document.getElementById('exName').value = '首批原料采购'; document.getElementById('exAmt').value = 60000; document.getElementById('exAdd').click(); });
await p.waitForTimeout(900);
const c2 = await p.evaluate(() => { const pr = XPROJ2[0]; const ex = pr.expenses[0]; const ap = APPR.find(a => a.id === ex.apprId || (a.projectId === pr.id && a.expenseId === ex.id)); return { exStatus: ex.status, apprNo: ap ? ap.no : null, apprStatus: ap ? ap.status : null, cash: GAME_CASH }; });
console.log('expense:', JSON.stringify(c2));
// approve + execute the linked payment approval
await p.evaluate(() => { const pr = XPROJ2[0]; const ex = pr.expenses[0]; const ap = APPR.find(a => a.projectId === pr.id && a.expenseId === ex.id); let g = 0; while (ap.status === '待审批' && g++ < 5) apprAct(ap.id, 'approve', '同意'); execAppr(ap.id); });
await p.waitForTimeout(700);
const c3 = await p.evaluate(() => { const pr = XPROJ2[0]; return { exStatus: pr.expenses[0].status, spent: projSpent(pr), cash: GAME_CASH }; });
console.log('after pay:', JSON.stringify(c3));
// complete all tasks of the new project -> accept
await p.evaluate(() => document.querySelector('[data-ptab="0"]').click());
await p.waitForTimeout(700);
await p.evaluate(() => { const pr = XPROJ2[0]; pr.tasks.forEach(t => t.pr = 100); renderProjDetail(document.getElementById('sheetBody')); });
await p.waitForTimeout(700);
await p.evaluate(() => document.querySelector('[data-ptab="3"]').click());
await p.waitForTimeout(900);
await p.evaluate(() => { const b = document.getElementById('accBtn'); if (b) b.click(); });
await p.waitForTimeout(900);
await p.screenshot({ path: '/tmp/pj-close.png', timeout: 60000 });
const c4 = await p.evaluate(() => ({ status: XPROJ2[0].status }));
console.log('closeout:', JSON.stringify(c4));
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
