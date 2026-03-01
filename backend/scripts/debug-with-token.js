const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

const USER = {
  id: 1,
  username: "admin",
  email: "admin@iot-home.com",
  role: "admin"
};

const PAGES = [
  { name: 'Dashboard', path: '/' },
  { name: 'Devices', path: '/devices', expectedApis: ['/api/v1/devices'] },
  { name: 'Device Detail', path: '/devices/TH001', expectedApis: ['/api/v1/devices/TH001'] },
  { name: 'Alarms', path: '/alarms', expectedApis: ['/api/v1/alarms'] },
  { name: 'History', path: '/history', expectedApis: ['/api/v1/telemetry'] },
  { name: 'Settings', path: '/settings', expectedApis: ['/api/v1/users/me'] },
];

async function debugPages() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  
  // Capture network
  const networkLogs = [];
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.url().includes('/api/')) {
      networkLogs.push({ 
        type: 'req', 
        method: req.method(), 
        url: req.url(),
        hasAuth: !!req.headers()['authorization']
      });
    }
    req.continue();
  });
  page.on('response', async res => {
    if (res.url().includes('/api/')) {
      networkLogs.push({ type: 'res', status: res.status(), url: res.url() });
    }
  });
  page.on('requestfailed', req => {
    if (req.url().includes('/api/')) {
      networkLogs.push({ type: 'fail', error: req.failure()?.errorText, url: req.url() });
    }
  });
  
  // Setup auth - set both token and auth-storage
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  
  await page.evaluate((t, user) => {
    // Set token for api.js interceptor
    localStorage.setItem('token', t);
    // Set auth-storage for Zustand store
    localStorage.setItem('auth-storage', JSON.stringify({
      state: { token: t, user: user, isAuthenticated: true },
      version: 0
    }));
  }, TOKEN, USER);
  
  console.log('✅ Auth token set\n');
  
  const results = [];
  
  console.log('='.repeat(75));
  console.log('🔍 Page & API Testing');
  console.log('='.repeat(75));
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 ${pageInfo.name}`);
    console.log('-'.repeat(75));
    
    const startCount = networkLogs.length;
    
    await page.goto(`http://localhost:5173${pageInfo.path}`, { 
      waitUntil: 'networkidle2',
      timeout: 15000
    });
    await new Promise(r => setTimeout(r, 3000));
    
    const pageLogs = networkLogs.slice(startCount);
    const requests = pageLogs.filter(l => l.type === 'req');
    const responses = pageLogs.filter(l => l.type === 'res');
    const failures = pageLogs.filter(l => l.type === 'fail');
    
    console.log(`  Requests: ${requests.length}`);
    
    requests.forEach(r => {
      const authIcon = r.hasAuth ? '🔑' : '⚠️';
      const url = r.url.replace('http://localhost:3000', '').substring(0, 50);
      console.log(`    ${authIcon} ${r.method} ${url}`);
    });
    
    responses.forEach(r => {
      const icon = r.status >= 400 ? '❌' : '✅';
      console.log(`    ${icon} ${r.status} ${r.url.replace('http://localhost:3000', '').substring(0, 45)}`);
    });
    
    failures.forEach(f => {
      console.log(`    ❌ FAILED: ${f.error}`);
    });
    
    results.push({
      name: pageInfo.name,
      requests: requests.length,
      withAuth: requests.filter(r => r.hasAuth).length,
      success: responses.filter(r => r.status < 400).length,
      errors: responses.filter(r => r.status >= 400).length + failures.length
    });
  }
  
  // Summary
  console.log('\n' + '='.repeat(75));
  console.log('📊 SUMMARY');
  console.log('='.repeat(75));
  
  console.log('\n┌─────────────────────┬──────────┬──────────┬─────────┬─────────┐');
  console.log('│ Page                │ Requests │ With Auth│ Success │ Errors  │');
  console.log('├─────────────────────┼──────────┼──────────┼─────────┼─────────┤');
  
  results.forEach(r => {
    const icon = r.errors > 0 ? '⚠️ ' : '✅';
    console.log(`│ ${icon} ${r.name.padEnd(19)} │ ${String(r.requests).padStart(8)} │ ${String(r.withAuth).padStart(8)} │ ${String(r.success).padStart(7)} │ ${String(r.errors).padStart(7)} │`);
  });
  
  console.log('└─────────────────────┴──────────┴──────────┴─────────┴─────────┘');
  
  await browser.close();
}

debugPages().catch(console.error);
