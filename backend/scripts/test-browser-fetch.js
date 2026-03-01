const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

async function testBrowserFetch() {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process'
    ]
  });
  
  const page = await browser.newPage();
  
  // Set token
  await page.goto('http://localhost:5173/login');
  await page.evaluate((t) => {
    localStorage.setItem('token', t);
  }, TOKEN);
  
  console.log('Testing fetch in browser...\n');
  
  // Execute fetch directly in browser context
  const result = await page.evaluate(async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('Token exists:', !!token);
      
      const response = await fetch('/api/v1/devices', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      
      const body = await response.text();
      return {
        status: response.status,
        statusText: response.statusText,
        bodyLength: body.length,
        bodyPreview: body.substring(0, 200)
      };
    } catch (error) {
      return {
        error: error.message,
        stack: error.stack
      };
    }
  });
  
  console.log('Fetch result:');
  console.log(JSON.stringify(result, null, 2));
  
  await browser.close();
}

testBrowserFetch().catch(console.error);
