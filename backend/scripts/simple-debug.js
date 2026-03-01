const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

async function simpleDebug() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Just log responses without interception
  page.on('response', async res => {
    if (res.url().includes('/api/')) {
      const status = res.status();
      const url = res.url().replace('http://localhost:3000', '');
      console.log(`[${status}] ${url}`);
      
      // Try to get response body
      try {
        const body = await res.text();
        console.log(`  Body length: ${body.length}`);
        if (body.length > 0) {
          const parsed = JSON.parse(body);
          console.log(`  Code: ${parsed.code}, Message: ${parsed.message}`);
        }
      } catch (e) {
        console.log(`  Body: (not JSON)`);
      }
    }
  });
  
  // Set auth
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  await page.evaluate((t) => {
    localStorage.setItem('token', t);
    localStorage.setItem('auth-storage', JSON.stringify({
      state: { token: t, user: { id: 1, role: 'admin' }, isAuthenticated: true },
      version: 0
    }));
  }, TOKEN);
  
  console.log('Navigating to Devices...\n');
  
  await page.goto('http://localhost:5173/devices', { 
    waitUntil: 'networkidle2',
    timeout: 20000
  });
  
  await new Promise(r => setTimeout(r, 5000));
  
  // Check if data loaded
  const hasData = await page.evaluate(() => 
    document.body.innerText.includes('温度传感器组 A')
  );
  
  console.log(`\nPage has device data: ${hasData}`);
  
  await browser.close();
}

simpleDebug().catch(console.error);
