const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

async function testAxios() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Monitor network
  page.on('response', async res => {
    if (res.url().includes('/api/v1/devices')) {
      console.log(`Response: ${res.status()} ${res.url()}`);
    }
  });
  
  // Set token
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  await page.evaluate((t) => {
    localStorage.setItem('token', t);
  }, TOKEN);
  
  console.log('\nTesting with axios (via deviceApi)...');
  
  // Navigate to devices page which uses deviceApi
  await page.goto('http://localhost:5173/devices', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 5000));
  
  // Check console for errors
  const logs = await page.evaluate(() => {
    return window.__consoleLogs || [];
  });
  
  console.log('\nConsole logs:', logs);
  
  // Check if data loaded
  const content = await page.evaluate(() => ({
    hasDevices: document.body.innerText.includes('温度传感器组 A'),
    bodyText: document.body.innerText.substring(0, 500)
  }));
  
  console.log('\nPage content:', content.bodyText);
  console.log('Has devices:', content.hasDevices);
  
  await browser.close();
}

testAxios().catch(console.error);
