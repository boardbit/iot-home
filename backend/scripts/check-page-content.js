const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

async function checkPages() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Capture console messages
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`[Console Error] ${msg.text()}`);
    }
  });
  
  // Capture page errors
  page.on('pageerror', err => {
    console.log(`[Page Error] ${err.message}`);
  });
  
  // Set token and navigate
  await page.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' });
  await page.evaluate((t) => {
    localStorage.setItem('token', t);
  }, TOKEN);
  
  console.log('Testing Devices page...\n');
  
  // Test Devices page
  await page.goto('http://localhost:5173/devices', { waitUntil: 'networkidle2', timeout: 15000 });
  await new Promise(r => setTimeout(r, 3000));
  
  const content = await page.content();
  console.log('Page content preview:');
  console.log(content.substring(0, 2000));
  console.log('\n...');
  
  // Check for specific elements
  const hasTable = await page.$('table') !== null;
  const hasCard = await page.$('[class*="card"]') !== null;
  const hasError = content.includes('error') || content.includes('Error');
  
  console.log(`\nElement check:`);
  console.log(`  Has table: ${hasTable}`);
  console.log(`  Has card: ${hasCard}`);
  console.log(`  Has error text: ${hasError}`);
  
  // Screenshot
  await page.screenshot({ path: '/tmp/devices-page.png', fullPage: true });
  console.log(`\nScreenshot saved: /tmp/devices-page.png`);
  
  await browser.close();
}

checkPages().catch(console.error);
