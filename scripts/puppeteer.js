const puppeteer = require('puppeteer');
const fs = require('fs');

const _genImageFromHtmlContent_ = async (url) => {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox']
    });
    const page = await browser.newPage();
    try {
        await page.goto(url, { waitUntil: 'networkidle2' });
        const contentBox = await page.$eval('body', (element) => {
            const rect = element.getBoundingClientRect();
            return {
                x: rect.left,
                y: rect.top,
                width: rect.width,
                height: rect.height,
            };
        });
        const image = await page.screenshot({
            encoding: 'base64',
            clip: {
                x: contentBox.x,
                y: contentBox.y,
                width: contentBox.width,
                height: contentBox.height + 30,
            },
        });
        await browser.close();

        const buffer = Buffer.from(image, 'base64');
        fs.writeFile('./docs/screenshot/source.png', buffer, err => {
            if (err) console.error('Failed to save image:', err);
            else console.log('Success to save image');
        });
    } catch (error) {
        console.error('Error during page load or screenshot:', error);
        await browser.close();
    }
};

(async () => {
    try {
        await _genImageFromHtmlContent_('http://localhost:5173'); // Pass URL instead of HTML content
    } catch (error) {
        console.error('Error generating image:', error);
    }
})();