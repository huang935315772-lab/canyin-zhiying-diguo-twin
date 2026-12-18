/* 定点探查 3：签字仪式 approve 点后等级不动（轮询时间线定位是渲染/点击/450ms 盖章延时/执行哪一环） */
import { chromium } from 'playwright';
const TWIN = 'http://127.0.0.1:8896/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('  [pageerror] ' + e.message.slice(0, 200)));
async function pollStatus(id, label, maxMs = 25000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const s = await page.evaluate(i => {
      const a = GAME.state.approvals.list.find(x => x.id === i);
      return a ? { status: a.status, done: a.levels.filter(l => l.status === 'done').length } : null;
    }, id);
    const ov = await page.evaluate(() => !!document.querySelector('.imm-overlay'));
    console.log(`  [${label} +${Date.now() - t0}ms] status=${s && s.status} done=${s && s.done} overlay=${ov}`);
    if (s && s.done >= 1) return true;
    await sleep(250);
  }
  return false;
}
try {
  await page.goto(TWIN, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(8000);
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click());
  await sleep(300);
  /* --- A：immSignAppr 直开签字仪式，DOM 点 approve --- */
  const id = await page.evaluate(() => newAppr('采购申请', '供应链中心', '测试人', 1000, '探查签字单', '测试').id);
  const opened = await page.evaluate(i => immSignAppr(i, 'approve'), id);
  await sleep(500);
  const dom = await page.evaluate(() => {
    const b = document.querySelector('.imm-opt[data-imm-opt="approve"]');
    return {
      opened: !!document.querySelector('.imm-overlay'),
      title: (document.querySelector('.imm-title') || {}).textContent || '',
      approveBtn: b ? ('disabled=' + b.disabled + ' visible=' + (b.getBoundingClientRect().width > 0)) : 'NOT FOUND',
      seal: !!document.getElementById('immSeal'),
    };
  });
  console.log('  开签字仪式：' + JSON.stringify(opened && { ok: opened.ok, opened: opened.opened }) + ' DOM：' + JSON.stringify(dom));
  await page.evaluate(() => document.querySelector('.imm-opt[data-imm-opt="approve"]').click());
  await sleep(300);
  const afterClick = await page.evaluate(() => {
    const seal = document.getElementById('immSeal');
    const dlg = document.querySelector('.imm-dialog');
    return { sealShown: seal ? !seal.hidden : 'no-seal', sealAnim: seal ? seal.classList.contains('imm-seal-drop') : false, dlgFly: dlg ? dlg.classList.contains('imm-fly') : false };
  });
  console.log('  点后 300ms：' + JSON.stringify(afterClick) + '（seal 出现 + 飞走动画 = 处理器已执行，只等 450ms 盖章延时）');
  console.log('  已 DOM 点 approve，轮询等级（最长 25 秒）：');
  const advanced = await pollStatus(id, 'A', 25000);
  console.log('  A 结论：' + (advanced ? '等级推进了' : '25 秒内等级未推进'));
  if (!advanced) {
    const r = await page.evaluate(i => {
      try { return immSignAct(i, 'approve', '同意'); } catch (e) { return { error: String(e) }; }
    }, id);
    await sleep(500);
    const s = await page.evaluate(i => {
      const a = GAME.state.approvals.list.find(x => x.id === i);
      return a ? { status: a.status, done: a.levels.filter(l => l.status === 'done').length } : null;
    }, id);
    console.log('  直接 immSignAct 对照：' + JSON.stringify(r) + ' → ' + JSON.stringify(s));
  }
} catch (e) {
  console.log('  ❌ 探查异常：' + (e.message || e).slice(0, 300));
} finally {
  await browser.close().catch(() => {});
}
