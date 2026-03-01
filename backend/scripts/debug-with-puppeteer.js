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

async function debugPages() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  const results = [];
  
  // Capture all network requests
  const requests = [];
  page.on('request', req => {
    if (req.url().includes('/api/')) {
      requests.push({
        type: 'request',
        method: req.method(),
        url: req.url().replace('http://localhost:3000', '')
      });
    }
  });
  
  page.on('response', async res => {
    if (res.url().includes('/api/')) {
      requests.push({
        type: 'response',
        status: res.status(),
        url: res.url().replace('http://localhost:3000', '')
      });
    }
  });
  
  page.on('requestfailed', req => {
    if (req.url().includes('/api/')) {
      requests.push({
        type: 'failed',
        error: req.failure()?.errorText || 'Unknown',
        url: req.url().replace('http://localhost:3000', '')
      });
    }
  });
  
  // Simulate login
  console.log('🔐 Setting up authentication...');
  await page.goto('http://localhost:5173/login');
  await page.evaluate((t) => {
    localStorage.setItem('token', t);
  }, TOKEN);
  
  console.log('✅ Token set in localStorage\n');
  
  // Test each page
  console.log('='.repeat(70));
  console.log('🔍 Starting Page Testing');
  console.log('='.repeat(70));
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 Testing: ${pageInfo.name} (${pageInfo.path})`);
    console.log('-'.repeat(70));
    
    // Clear previous requests
    const startIndex = requests.length;
    
    // Navigate to page
    await page.goto(`http://localhost:5173${pageInfo.path}`, { waitUntil: 'networkidle2', timeout: 10000 });
    
    // Wait for any additional requests
    await new Promise(r => setTimeout(r, 2000));
    
    // Get page requests
    const pageRequests = requests.slice(startIndex);
    const apiCalls = pageRequests.filter(r => r.type === 'request');
    const apiResponses = pageRequests.filter(r => r.type === 'response');
    const failed = pageRequests.filter(r => r.type === 'failed');
    
    console.log(`  API Calls: ${apiCalls.length}`);
    
    // Group by status
    apiResponses.forEach(r => {
      const icon = r.status >= 400 ? '❌' : '✅';
      const url = r.url.length > 55 ? r.url.substring(0, 52) + '...' : r.url.padEnd(55);
      console.log(`  ${icon} ${String(r.status).padStart(3)} ${url}`);
    });
    
    failed.forEach(f => {
      console.log(`  ❌ FAILED: ${f.error} - ${f.url}`);
    });
    
    results.push({
      page: pageInfo.name,
      path: pageInfo.path,
      calls: apiCalls.length,
      success: apiResponses.filter(r => r.status < 400).length,
      errors: apiResponses.filter(r => r.status >= 400).length + failed.length,
      failed: failed.length
    });
  }
  
  // Summary
  console.log('\n' + '='.repeat(70));
  console.log('📊 FINAL SUMMARY');
  console.log('='.repeat(70));
  
  console.log('\n┌─────────────────────┬─────────┬─────────┬─────────┬────────┐');
  console.log('│ Page                │ Calls   │ Success │ Errors  │ Failed │');
  console.log('├─────────────────────┼─────────┼─────────┼─────────┼────────┤');
  
  let totalCalls = 0;
  let totalErrors = 0;
  let totalFailed = 0;
  
  results.forEach(r => {
    const icon = r.errors > 0 || r.failed > 0 ? '⚠️' : '✅';
    const name = r.page.padEnd(19);
    const calls = String(r.calls).padStart(7);
    const success = String(r.success).padStart(7);
    const errors = String(r.errors).padStart(7);
    const failed = String(r.failed).padStart(6);
    console.log(`│ ${icon} ${name} │ ${calls} │ ${success} │ ${errors} │ ${failed} │`);
    totalCalls += r.calls;
    totalErrors += r.errors;
    totalFailed += r.failed;
  });
  
  console.log('├─────────────────────┼─────────┼─────────┼─────────┼────────┤');
  console.log(`│ TOTAL               │ ${String(totalCalls).padStart(7)} │ ${String(totalCalls-totalErrors).padStart(7)} │ ${String(totalErrors).padStart(7)} │ ${String(totalFailed).padStart(6)} │`);
  console.log('└─────────────────────┴─────────┴─────────┴─────────┴────────┘');
  
  if (totalErrors === 0 && totalFailed === 0) {
    console.log('\n✨ All pages loaded successfully with no API errors!');
  } else {
    console.log(`\n⚠️  Found ${totalErrors} API errors and ${totalFailed} failed requests`);
  }
  
  await browser.close();
}

debugPages().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
