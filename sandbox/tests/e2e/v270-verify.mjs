import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errs = [], cerrs = [];
page.on('pageerror', e => errs.push(e.message.slice(0,200)));
page.on('console', m => { if (m.type()==='error' && !/Cannot style non-existing layer/.test(m.text())) cerrs.push(m.text().slice(0,200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(12000);
const out = await page.evaluate(() => {
  const has = (expr) => { try { return eval('typeof (' + expr + ')') !== 'undefined'; } catch(e) { return false; } };
  let saveToast = '';
  try { const r = eval('twinSaveNow()'); saveToast = typeof r === 'string' ? r : JSON.stringify(r).slice(0,200); } catch(e) { saveToast = 'ERR ' + e.message; }
  let line = null, proposeNoBoard = null, remember = null;
  try { line = eval('GAME.sel.governanceMajorLine()'); } catch(e) { line = 'ERR ' + e.message; }
  try { proposeNoBoard = eval('GAME.mut.governance.proposeMajorLine(800000)'); } catch(e) { proposeNoBoard = 'ERR ' + e.message; }
  try { remember = eval('GAME.mut.scfinance.setAmountDraftRemember(true)'); } catch(e) { remember = 'ERR ' + e.message; }
  return {
    title: document.title,
    version: eval('TWIN_GAME_VERSION'),
    entries: {
      proposeMajorLine: has('GAME.mut.governance.proposeMajorLine'),
      governanceMajorLine: has('GAME.sel.governanceMajorLine'),
      setAmountDraftRemember: has('GAME.mut.scfinance.setAmountDraftRemember'),
      confirmDownload: has('GAME.sel.fdrMajorConfirmDownload'),
    },
    line, proposeNoBoard, remember, saveToast,
  };
});
console.log(JSON.stringify(out, null, 1));
await page.screenshot({ path: '/home/hatch/workspace/v270-live-main.png', timeout: 90000, animations: 'disabled' });
console.log('pageerrors', errs.length, errs);
console.log('consoleerrors', cerrs.length, cerrs);
await browser.close();
if (errs.length || cerrs.length || out.version !== 'v2.70' || Object.values(out.entries).some(v=>!v)) process.exit(1);
