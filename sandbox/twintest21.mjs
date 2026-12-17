import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 130)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
await p.evaluate(() => document.querySelectorAll('#rail button')[3].click());
await p.waitForTimeout(1300);
await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[2].click());
await p.waitForTimeout(1500);
await p.screenshot({ path: '/tmp/ap-center.png', timeout: 60000 });
const s1 = await p.evaluate(() => {
  seedAppr();
  const po = APPR.find(a => a.type === '采购申请');
  const ct = APPR.find(a => a.type === '合同审批');
  const bg = APPR.find(a => a.type === '预算申请');
  return { total: APPR.length, pend: apprCount(), held: BUDGET_HELD, poLevels: po.levels.map(l => l.role + ':' + l.status), ctLevels: ct.levels.map(l => l.role + ':' + l.status), bgId: bg.id, poId: po.id };
});
console.log('seed:', JSON.stringify(s1));
// approve 采购申请 (applicant 王磊 auto-passed, current = 财务总监)
await p.evaluate((id) => { apprAct(id, 'approve', '同意'); }, s1.poId);
await p.waitForTimeout(700);
const s2 = await p.evaluate((id) => { const a = APPR.find(x => x.id === id); return { status: a.status, cash: GAME_CASH, pos0: BIZ.pos[0] }; }, s1.poId);
console.log('after approve po:', JSON.stringify(s2));
// execute it -> payment
await p.evaluate((id) => { execAppr(id); }, s1.poId);
await p.waitForTimeout(700);
const s3 = await p.evaluate((id) => { const a = APPR.find(x => x.id === id); return { status: a.status, cash: GAME_CASH, pos0: BIZ.pos[0], held: BUDGET_HELD }; }, s1.poId);
console.log('after exec po:', JSON.stringify(s3));
// reject 预算申请 -> budget released
await p.evaluate((id) => { apprAct(id, 'reject', '预算超支，本月不再追加'); }, s1.bgId);
await p.waitForTimeout(700);
const s4 = await p.evaluate((id) => { const a = APPR.find(x => x.id === id); return { status: a.status, held: BUDGET_HELD }; }, s1.bgId);
console.log('after reject budget:', JSON.stringify(s4));
// return + resubmit a marketing approval
const mk = await p.evaluate(() => { const a = APPR.find(x => x.type === '营销活动'); return a.id; });
await p.evaluate((id) => { apprAct(id, 'return', '请补充 ROI 测算'); }, mk);
await p.waitForTimeout(500);
await p.evaluate((id) => { resubmitAppr(id); }, mk);
await p.waitForTimeout(700);
const s5 = await p.evaluate((id) => { const a = APPR.find(x => x.id === id); return { status: a.status, cur: curLevel(a).role, hist: a.history.length }; }, mk);
console.log('return+resubmit:', JSON.stringify(s5));
await p.evaluate(() => renderAppr(document.getElementById('sheetBody')));
await p.waitForTimeout(900);
await p.screenshot({ path: '/tmp/ap-after.png', timeout: 60000 });
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
