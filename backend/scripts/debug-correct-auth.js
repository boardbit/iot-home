const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

const USER = {
  id: 1,
  username: "admin",
  email: "admin@iot-home.com",
  role: "admin"
};

const PAGES = [
  { name: 'Dashboard', path: '/', apis: [] },
  { name: 'Devices', path: '/devices', apis: ['/api/v1/devices'] },
  { name: 'Device Detail', path: '/devices/TH001', apis: ['/api/v1/devices/TH001', '/api/v1/devices/TH001/temperatures'] },
  { name: 'Alarms', path: '/alarms', apis: ['/api/v1/alarms'] },
  { name: 'History', path: '/history', apis: ['/api/v1/telemetry'] },
  { name: 'Settings', path: '/settings', apis: ['/api/v1/users/me'] },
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
      networkLogs.push({ type: 'req', method: req.method(), url: req.url() });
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
  
  // Capture console errors
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', err => {
    consoleErrors.push(err.message);
  });
  
  // Setup auth - navigate first then set localStorage
  console.log('🔐 Setting up authentication...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  
  // Set auth-storage for Zustand store
  const authState = {
    state: {
      token: TOKEN,
      user: USER,
      isAuthenticated: true
    },
    version: 0
  };
  
  await page.evaluate((state) => {
    localStorage.setItem('auth-storage', JSON.stringify(state));
  }, authState);
  
  console.log('✅ Auth state set in localStorage');
  
  // Test results
  const results = [];
  
  console.log('\n' + '='.repeat(75));
  console.log('🔍 Starting Page Testing');
  console.log('='.repeat(75));
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 ${pageInfo.name} (${pageInfo.path})`);
    console.log('-'.repeat(75));
    
    // Clear logs
    const startCount = networkLogs.length;
    consoleErrors.length = 0;
    
    // Navigate
    await page.goto(`http://localhost:5173${pageInfo.path}`, { 
      waitUntil: 'networkidle2',
      timeout: 15000
    });
    await new Promise(r => setTimeout(r, 3000));
    
    // Check results
    const pageLogs = networkLogs.slice(startCount);
    const responses = pageLogs.filter(l => l.type === 'res');
    const failures = pageLogs.filter(l => l.type === 'fail');
    
    console.log(`  API calls: ${pageLogs.filter(l => l.type === 'req').length}`);
    
    responses.forEach(r => {
      const icon = r.status >= 400 ? '❌' : '✅';
      const url = r.url.replace('http://localhost:3000', '').substring(0, 55);
      console.log(`    ${icon} ${r.status} ${url}`);
    });
    
    failures.forEach(f => {
      console.log(`    ❌ FAILED: ${f.error}`);
    });
    
    if (consoleErrors.length > 0) {
      console.log(`  ⚠️ Console errors: ${consoleErrors.length}`);
    }
    
    results.push({
      name: pageInfo.name,
      calls: pageLogs.filter(l => l.type === 'req').length,
      success: responses.filter(r => r.status < 400).length,
      errors: responses.filter(r => r.status >= 400).length + failures.length
    });
  }
  
  // Summary
  console.log('\n' + '='.repeat(75));
  console.log('📊 FINAL SUMMARY');
  console.log('='.repeat(75));
  
  console.log('\n┌─────────────────────┬─────────┬─────────┬─────────┐');
  console.log('│ Page                │ Calls   │ Success │ Errors  │');
  console.log('├─────────────────────┼─────────┼─────────┼─────────┤');
  
  let totalCalls = 0;
  let totalErrors = 0;
  
  results.forEach(r => {
    const icon = r.errors > 0 ? '⚠️ ' : '✅';
    console.log(`│ ${icon} ${r.name.padEnd(19)} │ ${String(r.calls).padStart(7)} │ ${String(r.success).padStart(7)} │ ${String(r.errors).padStart(7)} │`);
    totalCalls += r.calls;
    totalErrors += r.errors;
  });
  
  console.log('├─────────────────────┼─────────┼─────────┼─────────┤');
  console.log(`│ TOTAL               │ ${String(totalCalls).padStart(7)} │ ${String(totalCalls-totalErrors).padStart(7)} │ ${String(totalErrors).padStart(7)} │`);
  console.log('└─────────────────────┴─────────┴─────────┴─────────┘');
  
  // Save screenshot of last page
  await page.screenshot({ path: '/tmp/last-page.png' });
  console.log('\n📸 Screenshot saved: /tmp/last-page.png');
  
  await browser.close();
}

debugPages().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
