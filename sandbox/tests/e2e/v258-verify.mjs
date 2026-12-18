import { chromium } from 'playwright';
const BENIGN = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
const pageErrors = [], consoleErrors = [];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error' && !BENIGN.test(m.text())) consoleErrors.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'domcontentloaded', timeout: 90000, animations: 'disabled' });
await page.waitForTimeout(6000);
const probe = await page.evaluate(() => {
  const out = {};
  out.title = document.title;
  try { out.version = TWIN_GAME_VERSION; } catch (e) { out.version = 'ERR ' + e.message; }
  const fns = ['groupfinTransfer','groupfinAssess','groupfinDividend','riskmgmtStoreTrafficFactor','riskmgmtExpectedPayout','capopsNewHolderRelationAction','capopsHolderSupport','capopsEquitySnapshot','overseasStoreContribution','overseasStoreMonth','overseasRecordTransfer'];
  out.fns = {}; for (const f of fns) out.fns[f] = typeof window[f];
  try { out.mutGroupfin = Object.keys(GAME.mut.groupfin); } catch (e) { out.mutGroupfin = 'ERR'; }
  try { out.trafficFactorNoIncident = riskmgmtStoreTrafficFactor('nope-store'); } catch (e) { out.trafficFactorNoIncident = 'ERR ' + e.message; }
  try { const ep = riskmgmtExpectedPayout(6000); out.expectedPayout = JSON.stringify(ep).slice(0, 300); } catch (e) { out.expectedPayout = 'ERR ' + e.message; }
  try { out.groupfinKeyBefore = !!(GAME.state && GAME.state.groupfin); } catch (e) {}
  return out;
});
console.log(JSON.stringify(probe, null, 1));
await page.screenshot({ path: '/home/hatch/workspace/v258-live-main.png', timeout: 90000, animations: 'disabled' });
console.log('pageErrors:', JSON.stringify(pageErrors));
console.log('consoleErrors:', JSON.stringify(consoleErrors));
await browser.close();
