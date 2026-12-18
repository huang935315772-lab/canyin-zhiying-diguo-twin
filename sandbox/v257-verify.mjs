import { chromium } from 'playwright';
const errs=[], cerrs=[];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => errs.push(e.message.slice(0,200)));
page.on('console', m => { if (m.type()==='error' && !/winlights|mallglow|cars-glow/.test(m.text())) cerrs.push(m.text().slice(0,200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(6000);
const r = await page.evaluate(() => ({
  ver: (typeof TWIN_GAME_VERSION !== 'undefined') ? TWIN_GAME_VERSION : null,
  title: document.title,
  risk: !!(GAME.mut.riskmgmt && GAME.mut.riskmgmt.fileClaim && GAME.mut.riskmgmt.payIncidentArrears && typeof riskmgmtIncidentsForDay === 'function'),
  capops: !!(GAME.mut.capops && GAME.mut.capops.payNewHolderDividend && typeof capopsEquitySplit === 'function'),
  groupfin: !!(GAME.mut.groupfin && GAME.mut.groupfin.register && typeof groupfinHTML === 'function' && groupfinHTML().length > 0),
  overseas: !!(GAME.mut.overseas && GAME.mut.overseas.startThirdPrep),
  groupfinKey: !!(GAME.state && GAME.state.groupfin),
  riskHTML: (typeof riskmgmtHTML === 'function') ? riskmgmtHTML().includes('门店出事记录') : false,
}));
console.log(JSON.stringify(r));
await page.screenshot({ path: '/home/hatch/workspace/v257-live-main.png', timeout: 90000, animations: 'disabled' });
console.log('pageerrors', errs.length, errs.slice(0,3));
console.log('consoleerrors', cerrs.length, cerrs.slice(0,3));
await browser.close();
