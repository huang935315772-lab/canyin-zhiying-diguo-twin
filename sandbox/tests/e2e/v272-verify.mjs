import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errs = [], cerrs = [];
page.on('pageerror', e => errs.push(e.message.slice(0,300)));
page.on('console', m => { if (m.type()==='error' && !/Cannot style non-existing layer/.test(m.text())) cerrs.push(m.text().slice(0,300)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(12000);
const out = await page.evaluate(() => {
  const has = (expr) => { try { return eval('typeof (' + expr + ')') !== 'undefined'; } catch(e) { return false; } };
  let review = null, archive = null, settingsCard = '', save = null;
  try { review = eval('GAME.sel.governanceMajorLineReview()'); } catch(e) { review = {err:e.message}; }
  try { const a = eval("GAME.sel.overseasStoresArchiveExport('csv')"); archive = {storeCount:a.storeCount, segmentCount:a.segmentCount, rowCount:a.rowCount, filename:a.filename}; } catch(e) { archive = {err:e.message}; }
  try { settingsCard = eval('suiteScfDraftSettingsHTML()'); } catch(e) { settingsCard = 'ERR ' + e.message; }
  try { save = eval('twinSaveManual()'); } catch(e) { save = {err:e.message}; }
  return {
    title: document.title,
    version: eval('TWIN_GAME_VERSION'),
    entries: {
      governanceHistory: has('GAME.sel.governanceMajorLineReview'),
      overseasMergedExport: has('GAME.sel.overseasStoresArchiveExport'),
      overseasMergedDownload: has('GAME.mut.overseas.downloadStoresArchive'),
      settingsDraftCard: has('suiteScfDraftSettingsHTML'),
      simSliceEnv: has('SIM._mkSliceEnv'),
    },
    reviewHistory: review && Array.isArray(review.history) ? review.history.length : review,
    archive,
    settingsCardHasTitle: settingsCard.includes('票据与担保金额'),
    settingsCardHasState: settingsCard.includes('记住我填的数'),
    save,
    saveInfo: eval('twinSaveLastInfo()'),
  };
});
console.log(JSON.stringify(out, null, 1));
await page.screenshot({ path: '/home/hatch/workspace/v272-live-main.png', timeout: 90000, animations: 'disabled' });
// Open settings through visible navigation if present and verify rendered card.
const nav = page.locator('#btnSettings');
let settingsVisible = false;
if (await nav.count()) {
  await page.evaluate(() => document.querySelector('#btnSettings').click());
  await page.waitForTimeout(1500);
  settingsVisible = await page.locator('text=票据与担保金额').count().then(n => n > 0).catch(() => false);
}
console.log('settingsVisible', settingsVisible);
console.log('pageerrors', errs.length, errs);
console.log('consoleerrors', cerrs.length, cerrs);
await browser.close();
if (errs.length || cerrs.length || out.version !== 'v2.72' || Object.values(out.entries).some(v=>!v) || !out.settingsCardHasTitle || !settingsVisible) process.exit(1);
