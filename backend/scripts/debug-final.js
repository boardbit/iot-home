const puppeteer = require('puppeteer');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

const PAGES = [
  { name: 'Dashboard', path: '/', waitFor: '.space-y-6' },
  { name: 'Devices', path: '/devices', waitFor: 'table, .grid, .card' },
  { name: 'Device Detail', path: '/devices/TH001', waitFor: '.card, .detail' },
  { name: 'Alarms', path: '/alarms', waitFor: '.alarm, .card' },
  { name: 'History', path: '/history', waitFor: '.chart, .history' },
  { name: 'Settings', path: '/settings', waitFor: '.settings, .form' },
];

async function debugPages() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  const results = [];
  
  // Enable request interception
  await page.setRequestInterception(true);
  
  const requests = [];
  page.on('request', req => {
    if (req.url().includes('/api/')) {
      requests.push({
        type: 'request',
        method: req.method(),
        url: req.url().replace('http://localhost:3000', ''),
        timestamp: Date.now()
      });
    }
    req.continue();
  });
  
  page.on('response', async res => {
    if (res.url().includes('/api/')) {
      requests.push({
        type: 'response',
        status: res.status(),
        url: res.url().replace('http://localhost:3000', ''),
        timestamp: Date.now()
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
  
  // Set viewport
  await page.setViewport({ width: 1280, height: 800 });
  
  // Navigate and set token
  console.log('🔐 Setting up authentication...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' });
  await page.evaluate((t) => {
    localStorage.setItem('token', t);
  }, TOKEN);
  console.log('✅ Token set\n');
  
  // Test each page
  console.log('='.repeat(75));
  console.log('🔍 Starting Page Testing with API Monitoring');
  console.log('='.repeat(75));
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 Testing: ${pageInfo.name}`);
    console.log('-'.repeat(75));
    
    // Clear requests for this page
    const startIndex = requests.length;
    
    try {
      // Navigate
      await page.goto(`http://localhost:5173${pageInfo.path}`, { 
        waitUntil: 'networkidle2', 
        timeout: 15000 
      });
      
      // Wait for content
      await page.waitForSelector(pageInfo.waitFor, { timeout: 5000 });
      
      // Additional wait for any lazy-loaded data
      await new Promise(r => setTimeout(r, 2000));
      
    } catch (err) {
      console.log(`  ⚠️ Navigation warning: ${err.message}`);
    }
    
    // Get page requests
    const pageRequests = requests.slice(startIndex);
    const apiCalls = pageRequests.filter(r => r.type === 'request');
    const apiResponses = pageRequests.filter(r => r.type === 'response');
    const failed = pageRequests.filter(r => r.type === 'failed');
    
    console.log(`  API Calls: ${apiCalls.length}`);
    
    // Show each API call
    apiResponses.forEach(r => {
      const icon = r.status >= 400 ? '❌' : '✅';
      const url = r.url.length > 50 ? r.url.substring(0, 47) + '...' : r.url.padEnd(50);
      console.log(`    ${icon} ${String(r.status).padStart(3)} ${url}`);
    });
    
    failed.forEach(f => {
      console.log(`    ❌ FAILED: ${f.error}`);
    });
    
    if (apiCalls.length === 0) {
      console.log('    ℹ️ No API calls detected (may use mock data)');
    }
    
    results.push({
      page: pageInfo.name,
      path: pageInfo.path,
      calls: apiCalls.length,
      success: apiResponses.filter(r => r.status < 400).length,
      errors: apiResponses.filter(r => r.status >= 400).length + failed.length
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
    const name = r.page.padEnd(19);
    const calls = String(r.calls).padStart(7);
    const success = String(r.success).padStart(7);
    const errors = String(r.errors).padStart(7);
    console.log(`│ ${icon} ${name} │ ${calls} │ ${success} │ ${errors} │`);
    totalCalls += r.calls;
    totalErrors += r.errors;
  });
  
  console.log('├─────────────────────┼─────────┼─────────┼─────────┤');
  console.log(`│ TOTAL               │ ${String(totalCalls).padStart(7)} │ ${String(totalCalls-totalErrors).padStart(7)} │ ${String(totalErrors).padStart(7)} │`);
  console.log('└─────────────────────┴─────────┴─────────┴─────────┘');
  
  // Test summary
  console.log('\n📋 Test Notes:');
  console.log('  • Dashboard: Uses mock data (no API calls expected)');
  console.log('  • Devices: Should call /api/v1/devices');
  console.log('  • Alarms: Should call /api/v1/alarms');
  console.log('  • History: Should call /api/v1/telemetry');
  
  if (totalErrors === 0) {
    console.log('\n✅ All pages loaded successfully!');
  } else {
    console.log(`\n⚠️ Found ${totalErrors} API errors`);
  }
  
  await browser.close();
}

debugPages().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
