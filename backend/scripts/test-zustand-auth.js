const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

async function testZustandAuth() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Go to login page first
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  
  // Set auth in localStorage before React app initializes
  await page.evaluate((t) => {
    // Set token for axios interceptor
    localStorage.setItem('token', t);
    
    // Set auth-storage for Zustand store (must match the exact format)
    const authData = {
      state: {
        token: t,
        user: {
          id: 1,
          username: 'admin',
          email: 'admin@iot-home.com',
          role: 'ADMIN'
        },
        isAuthenticated: true
      },
      version: 0
    };
    localStorage.setItem('auth-storage', JSON.stringify(authData));
    
    return 'Auth data set';
  }, TOKEN);
  
  console.log('Auth data set in localStorage');
  
  // Now navigate to devices
  console.log('Navigating to devices...');
  await page.goto('http://localhost:5173/devices', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 5000));
  
  // Check current URL
  const currentUrl = await page.url();
  console.log('Current URL:', currentUrl);
  
  // Check localStorage
  const storage = await page.evaluate(() => ({
    token: localStorage.getItem('token'),
    authStorage: localStorage.getItem('auth-storage')
  }));
  
  console.log('\nLocalStorage:');
  console.log('  token exists:', !!storage.token);
  console.log('  auth-storage:', storage.authStorage ? 'exists' : 'missing');
  
  // Check page content
  const content = await page.evaluate(() => ({
    hasDevices: document.body.innerText.includes('TH001'),
    hasLoginForm: document.body.innerText.includes('管理员登录'),
    bodyText: document.body.innerText.substring(0, 600)
  }));
  
  console.log('\nPage analysis:');
  console.log('  Has TH001:', content.hasDevices);
  console.log('  Has login form:', content.hasLoginForm);
  console.log('\nContent preview:', content.bodyText);
  
  await browser.close();
}

testZustandAuth().catch(console.error);
