const puppeteer = require('puppeteer');
(async () => {
    const url = 'https://crex.live/scoreboard/E3K/1EM/16th-Match/RR-vs-RCB';
    const browser = await puppeteer.launch({headless: true});
    const page = await browser.newPage();
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 30000});
    
    // Attempt to extract text content of the page
    const text = await page.evaluate(() => document.body.innerText);
    console.log(text.substring(0, 1000));
    await browser.close();
})();
