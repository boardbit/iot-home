const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

async function testDevicesPage() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  
  // Collect all network activity
  const activities = [];
  
  page.on('request', req => {
    if (req.url().includes('/api/')) {
      activities.push({
        time: Date.now(),
        type: 'request',
        method: req.method(),
        url: req.url(),
        headers: req.headers()
      });
    }
  });
  
  page.on('response', async res => {
    if (res.url().includes('/api/')) {
      const body = await res.text().catch(() => '');
      activities.push({
        time: Date.now(),
        type: 'response',
        status: res.status(),
        url: res.url(),
        bodyPreview: body.substring(0, 100)
      });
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
  
  console.log('Auth set, navigating to Devices...\n');
  
  // Navigate to devices
  await page.goto('http://localhost:5173/devices', { 
    waitUntil: 'networkidle2',
    timeout: 20000
  });
  
  // Wait for data to load
  await new Promise(r => setTimeout(r, 5000));
  
  // Check page content
  const content = await page.evaluate(() => ({
    url: window.location.href,
    hasDevices: document.body.innerText.includes('TH001'),
    deviceCount: (document.body.innerText.match(/温度传感器组/g) || []).length,
    bodyText: document.body.innerText.substring(0, 800)
  }));
  
  console.log('Page URL:', content.url);
  console.log('\nPage content preview:');
  console.log(content.bodyText);
  console.log('\nHas TH001:', content.hasDevices);
  console.log('Device mentions:', content.deviceCount);
  
  console.log('\n=== Network Activity ===');
  const apiActivities = activities.filter(a => a.url.includes('/api/v1/'));
  apiActivities.forEach(a => {
    if (a.type === 'request') {
      const hasAuth = a.headers.authorization ? '🔑' : '⚠️';
      console.log(`${hasAuth} REQUEST ${a.method} ${a.url.replace('http://localhost:3000', '')}`);
    } else {
      const icon = a.status >= 400 ? '❌' : '✅';
      console.log(`${icon} RESPONSE ${a.status} ${a.url.replace('http://localhost:3000', '')}`);
      if (a.bodyPreview) {
        console.log(`   Body: ${a.bodyPreview.substring(0, 80)}...`);
      }
    }
  });
  
  // Screenshot
  await page.screenshot({ path: '/tmp/devices-test.png', fullPage: true });
  console.log('\nScreenshot: /tmp/devices-test.png');
  
  await browser.close();
}

testDevicesPage().catch(console.error);
