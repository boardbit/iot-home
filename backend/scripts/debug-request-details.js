const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

const USER = {
  id: 1,
  username: "admin",
  email: "admin@iot-home.com",
  role: "admin"
};

async function debugRequests() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Enable detailed logging
  page.on('request', req => {
    if (req.url().includes('/api/')) {
      console.log(`[REQUEST] ${req.method()} ${req.url()}`);
      console.log(`  Headers: ${JSON.stringify(req.headers())}`);
    }
  });
  
  page.on('response', async res => {
    if (res.url().includes('/api/')) {
      console.log(`[RESPONSE] ${res.status()} ${res.url()}`);
    }
  });
  
  page.on('requestfailed', req => {
    if (req.url().includes('/api/')) {
      console.log(`[FAILED] ${req.failure()?.errorText} - ${req.url()}`);
      console.log(`  Method: ${req.method()}`);
      console.log(`  Headers: ${JSON.stringify(req.headers())}`);
    }
  });
  
  // Setup auth
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  
  const authState = {
    state: { token: TOKEN, user: USER, isAuthenticated: true },
    version: 0
  };
  await page.evaluate((state) => {
    localStorage.setItem('auth-storage', JSON.stringify(state));
  }, authState);
  
  console.log('\n=== Testing Devices Page ===\n');
  
  await page.goto('http://localhost:5173/devices', { 
    waitUntil: 'networkidle2',
    timeout: 15000
  });
  
  await new Promise(r => setTimeout(r, 3000));
  
  // Get page content to see if data loaded
  const content = await page.evaluate(() => ({
    url: window.location.href,
    bodyText: document.body.innerText.substring(0, 500)
  }));
  
  console.log('\nPage URL:', content.url);
  console.log('Body preview:', content.bodyText);
  
  await browser.close();
}

debugRequests().catch(console.error);
