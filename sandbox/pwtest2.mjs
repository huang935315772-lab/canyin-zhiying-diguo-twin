import { chromium } from 'playwright';
for (const opts of [{ channel: 'chromium' }, {}]) {
  try {
    const browser = await chromium.launch({ ...opts, args: ['--no-sandbox','--disable-dev-shm-usage'] });
    const page = await browser.newPage();
    page.on('crash', () => console.log('CRASH', JSON.stringify(opts)));
    await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(15000);
    console.log('ALIVE', JSON.stringify(opts), await page.evaluate(() => window.TWIN_GAME_VERSION));
    await browser.close();
  } catch (e) { console.log('FAIL', JSON.stringify(opts), e.message.slice(0, 150)); }
}
