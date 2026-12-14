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
  let dlFile = null, line = null, draft = null, cap = null;
  try { dlFile = eval("GAME.sel.fdrMajorConfirmDownloadFile('csv')"); } catch(e) { dlFile = 'ERR ' + e.message; }
  try { line = eval('GAME.sel.governanceMajorLine()'); } catch(e) { line = 'ERR ' + e.message; }
  try { draft = eval('GAME.sel.scfinanceAmountDraft()'); } catch(e) { draft = 'ERR ' + e.message; }
  try { cap = eval('OV_PARAMS.reputationArchiveRangeCap'); } catch(e) { try { cap = eval('OVERSEAS_PARAMS.reputationArchiveRangeCap'); } catch(e2) { cap = 'unknown'; } }
  return {
    title: document.title,
    version: eval('TWIN_GAME_VERSION'),
    entries: {
      downloadFile: has('GAME.sel.fdrMajorConfirmDownloadFile'),
      download: has('GAME.sel.fdrMajorConfirmDownload'),
      governanceMajorLine: has('GAME.sel.governanceMajorLine'),
      scfinanceAmountDraft: has('GAME.sel.scfinanceAmountDraft'),
      resetAmountDraft: has('GAME.mut.scfinance.resetAmountDraft'),
    },
    dlFile: dlFile && { ok: dlFile.ok, filename: dlFile.filename, count: dlFile.count },
    line, draft, cap, saveToast,
  };
});
console.log(JSON.stringify(out, null, 1));
// 真点一次下载，确认文件真落盘（空档也应能下表头文件）
let downloadName = null;
try {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.evaluate(() => { eval("GAME.sel.fdrMajorConfirmDownload('csv')"); }),
  ]);
  downloadName = download.suggestedFilename();
  await download.saveAs('/tmp/v269-confirm-download.csv');
} catch (e) { downloadName = 'ERR ' + e.message; }
console.log('download', downloadName);
await page.screenshot({ path: '/home/hatch/workspace/v269-live-main.png', timeout: 90000, animations: 'disabled' });
console.log('pageerrors', errs.length, errs);
console.log('consoleerrors', cerrs.length, cerrs);
await browser.close();
if (errs.length || cerrs.length || out.version !== 'v2.69' || Object.values(out.entries).some(v=>!v) || !downloadName || String(downloadName).startsWith('ERR')) process.exit(1);
