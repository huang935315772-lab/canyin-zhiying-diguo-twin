import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [], cerrs = [];
page.on('pageerror', e => errs.push(e.message.slice(0,200)));
page.on('console', m => { if (m.type()==='error' && !/Cannot style non-existing layer/.test(m.text())) cerrs.push(m.text().slice(0,200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(6000);
const r = await page.evaluate(() => ({
  ver: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null,
  title: document.title,
  entries: {
    guideHTML: typeof guideHTML, guideStart: typeof (GAME.mut.guide||{}).start, guideTick: typeof guideV252Tick,
    paceHTML: typeof paceHTML, paceDiff: typeof paceDifficulty, paceRival: typeof paceRivalFactor,
    paceSpeed: typeof paceSpeedFactor, paceTick: typeof paceV252Tick,
    mrHTML: typeof monthreportHTML, mrTick: typeof monthreportV252Tick, mrGen: typeof monthreportGeneratePrev,
    csrRefresh: typeof csrRefreshPanels
  },
  factors: { rival: paceRivalFactor(), event: paceEventFactor(), speed: paceSpeedFactor(), diff: paceDifficulty() },
  htmlLens: { guide: guideHTML().length, pace: paceHTML().length, mr: monthreportHTML().length },
  noKeys: { guide: !('guide' in GAME.state), pace: !('pace' in GAME.state), mr: !('monthreport' in GAME.state) }
}));
console.log(JSON.stringify(r, null, 1));
await page.screenshot({ path: '/home/hatch/workspace/v252-live-main.png', timeout: 60000 });
console.log('pageerrors', errs.length, errs); console.log('consoleerrors', cerrs.length, cerrs);
await browser.close();
