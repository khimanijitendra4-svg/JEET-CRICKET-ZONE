const puppeteer = require('puppeteer');

(async () => {
    const url = 'https://crex.live/scoreboard/E3K/1EM/16th-Match/RR-vs-RCB'; // A recent match
    console.log("Launching browser...");
    const browser = await puppeteer.launch({headless: true});
    const page = await browser.newPage();
    console.log("Navigating to " + url);
    await page.goto(url, {waitUntil: 'networkidle2', timeout: 60000});
    
    const html = await page.evaluate(() => document.body.innerHTML);
    const fs = require('fs');
    fs.writeFileSync('crex_dump.html', html);
    
    const elements = await page.evaluate(() => {
        const classes = {};
        document.querySelectorAll('*[class]').forEach(el => {
            el.classList.forEach(c => {
                if(c.includes('score') || c.includes('over') || c.includes('comm') || c.includes('ball') || c.includes('run') || c.includes('player')) {
                    if(!classes[c]) classes[c] = el.innerText.substring(0, 50).replace(/\n/g, ' ');
                }
            });
        });
        return classes;
    });
    
    console.log(JSON.stringify(elements, null, 2));
    await browser.close();
})();
