const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

const PAGES = [
  { name: 'Dashboard', path: '/' },
  { name: 'Devices', path: '/devices' },
  { name: 'Device Detail', path: '/devices/TH001' },
  { name: 'Alarms', path: '/alarms' },
  { name: 'History', path: '/history' },
  { name: 'Settings', path: '/settings' },
];

async function fullDebug() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  
  // Collect network activity
  const networkLog = [];
  page.on('response', res => {
    if (res.url().includes('/api/')) {
      networkLog.push({
        type: 'response',
        status: res.status(),
        url: res.url().replace('http://localhost:3000', '')
      });
    }
  });
  
  // Set auth
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  await page.evaluate((t) => {
    localStorage.setItem('token', t);
    localStorage.setItem('auth-storage', JSON.stringify({
      state: { 
        token: t, 
        user: { id: 1, username: 'admin', role: 'ADMIN' }, 
        isAuthenticated: true 
      },
      version: 0
    }));
  }, TOKEN);
  
  console.log('='.repeat(75));
  console.log('🔍 Full Page & API Debug');
  console.log('='.repeat(75));
  
  const results = [];
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 ${pageInfo.name} (${pageInfo.path})`);
    console.log('-'.repeat(75));
    
    const startIdx = networkLog.length;
    
    await page.goto(`http://localhost:5173${pageInfo.path}`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 4000));
    
    const currentUrl = await page.url();
    const pageApis = networkLog.slice(startIdx);
    
    console.log(`  Final URL: ${currentUrl.replace('http://localhost:5173', '')}`);
    console.log(`  API Calls: ${pageApis.length}`);
    
    pageApis.forEach(api => {
      const icon = api.status >= 400 ? '❌' : '✅';
      console.log(`    ${icon} ${api.status} ${api.url}`);
    });
    
    // Check page content
    const content = await page.evaluate(() => ({
      hasError: document.body.innerText.includes('错误') || document.body.innerText.includes('Error'),
      isLoginPage: document.body.innerText.includes('管理员登录'),
      bodyPreview: document.body.innerText.substring(0, 200).replace(/\n/g, ' ')
    }));
    
    if (content.isLoginPage) {
      console.log('  ⚠️ Redirected to login page');
    }
    
    results.push({
      name: pageInfo.name,
      apis: pageApis.length,
      errors: pageApis.filter(a => a.status >= 400).length
    });
  }
  
  // Summary
  console.log('\n' + '='.repeat(75));
  console.log('📊 SUMMARY');
  console.log('='.repeat(75));
  console.log('\n┌─────────────────────┬─────────┬─────────┐');
  console.log('│ Page                │ APIs    │ Errors  │');
  console.log('├─────────────────────┼─────────┼─────────┤');
  results.forEach(r => {
    const icon = r.errors > 0 ? '⚠️ ' : '✅';
    console.log(`│ ${icon} ${r.name.padEnd(19)} │ ${String(r.apis).padStart(7)} │ ${String(r.errors).padStart(7)} │`);
  });
  console.log('└─────────────────────┴─────────┴─────────┘');
  
  await browser.close();
}

fullDebug().catch(console.error);
