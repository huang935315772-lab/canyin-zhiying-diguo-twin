import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 130)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
const r = await p.evaluate(() => {
  seedAppr();
  const po = APPR.find(a => a.title === 'Q4 肉类批量采购');
  const ct = APPR.find(a => a.title === '新总部大楼购置合同终稿');
  const out = { poLevels: po.levels.map(l => l.role + ':' + l.status), ctLevels: ct.levels.map(l => l.role + ':' + l.status), cash0: GAME_CASH };
  // full chain: approve until approved
  let guard = 0;
  while (po.status === '待审批' && guard++ < 5) apprAct(po.id, 'approve', '同意');
  out.afterApprove = { status: po.status, cash: GAME_CASH };
  execAppr(po.id);
  out.afterExec = { status: po.status, cash: GAME_CASH, pos0: BIZ.pos[0], hist: po.history.map(h => h.action) };
  return out;
});
console.log(JSON.stringify(r, null, 1));
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
