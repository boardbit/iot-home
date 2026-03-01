const puppeteer = require('puppeteer');

const PAGES = [
  { name: 'Dashboard', path: '/', expectedApis: [] },
  { name: 'Devices', path: '/devices', expectedApis: ['/api/v1/devices'] },
  { name: 'Device Detail', path: '/devices/TH001', expectedApis: ['/api/v1/devices/TH001'] },
  { name: 'Alarms', path: '/alarms', expectedApis: ['/api/v1/alarms'] },
  { name: 'History', path: '/history', expectedApis: ['/api/v1/telemetry'] },
  { name: 'Settings', path: '/settings', expectedApis: ['/api/v1/users/me'] },
];

async function finalDebug() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  
  // Collect network
  const networkLog = [];
  page.on('response', res => {
    if (res.url().includes('/api/')) {
      networkLog.push({ status: res.status(), url: res.url().replace('http://localhost:3000', '') });
    }
  });
  
  // Login
  console.log('🔐 Logging in...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
  
  await page.evaluate(async () => {
    const res = await fetch('http://localhost:5173/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    const data = await res.json();
    if (data.code === 200) {
      localStorage.setItem('token', data.data.token);
      localStorage.setItem('auth-storage', JSON.stringify({
        state: { token: data.data.token, user: data.data.user, isAuthenticated: true },
        version: 0
      }));
    }
  });
  
  console.log('✅ Login complete\n');
  
  // Test pages
  console.log('='.repeat(80));
  console.log('🔍 PAGE & API DEBUG REPORT');
  console.log('='.repeat(80));
  
  const results = [];
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 ${pageInfo.name} (${pageInfo.path})`);
    console.log('-'.repeat(80));
    
    const startIdx = networkLog.length;
    
    // Navigate
    await page.goto(`http://localhost:5173${pageInfo.path}`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 5000));
    
    const finalUrl = page.url();
    const pageApis = networkLog.slice(startIdx);
    
    // Check auth state in page
    const authState = await page.evaluate(() => {
      const authStorage = localStorage.getItem('auth-storage');
      const token = localStorage.getItem('token');
      return {
        hasToken: !!token,
        hasAuthStorage: !!authStorage,
        isAuthenticated: authStorage ? JSON.parse(authStorage).state?.isAuthenticated : false
      };
    });
    
    console.log(`  Final URL: ${finalUrl}`);
    console.log(`  Auth State: token=${authState.hasToken}, auth-storage=${authState.hasAuthStorage}, authenticated=${authState.isAuthenticated}`);
    console.log(`  API Calls: ${pageApis.length}`);
    
    pageApis.forEach(api => {
      const icon = api.status >= 400 ? '❌' : '✅';
      const url = api.url.length > 55 ? api.url.substring(0, 52) + '...' : api.url.padEnd(55);
      console.log(`    ${icon} ${String(api.status).padStart(3)} ${url}`);
    });
    
    if (pageApis.length === 0 && pageInfo.expectedApis.length > 0) {
      console.log(`    ⚠️ Expected APIs: ${pageInfo.expectedApis.join(', ')}`);
      console.log(`    ℹ️ Page may be using mock data`);
    }
    
    const wasRedirected = finalUrl !== `http://localhost:5173${pageInfo.path}`;
    
    results.push({
      name: pageInfo.name,
      url: pageInfo.path,
      finalUrl: finalUrl.replace('http://localhost:5173', ''),
      apis: pageApis.length,
      errors: pageApis.filter(a => a.status >= 400).length,
      redirected: wasRedirected,
      authenticated: authState.isAuthenticated
    });
  }
  
  // Final Summary
  console.log('\n' + '='.repeat(80));
  console.log('📊 FINAL SUMMARY');
  console.log('='.repeat(80));
  
  console.log('\n┌─────────────────────┬─────────────────────┬─────────┬─────────┬───────────┐');
  console.log('│ Page                │ Final URL           │ APIs    │ Errors  │ Status    │');
  console.log('├─────────────────────┼─────────────────────┼─────────┼─────────┼───────────┤');
  
  results.forEach(r => {
    let status;
    if (r.redirected && !r.authenticated) status = '🔒 No Auth';
    else if (r.apis === 0 && r.url !== '/') status = '⚠️ Mock Data';
    else if (r.errors > 0) status = '❌ Errors';
    else status = '✅ OK';
    
    console.log(`│ ${r.name.padEnd(19)} │ ${r.finalUrl.padEnd(19)} │ ${String(r.apis).padStart(7)} │ ${String(r.errors).padStart(7)} │ ${status.padEnd(9)} │`);
  });
  
  console.log('└─────────────────────┴─────────────────────┴─────────┴─────────┴───────────┘');
  
  // Analysis
  console.log('\n📋 ANALYSIS:');
  console.log('  • Dashboard: Uses mock data (no API calls expected)');
  console.log('  • Other pages: Being redirected to Dashboard');
  console.log('  • Issue: Auth state may be lost on navigation or route guards not working correctly');
  
  // Screenshot
  await page.screenshot({ path: '/tmp/debug-final.png', fullPage: true });
  console.log('\n📸 Screenshot: /tmp/debug-final.png');
  
  await browser.close();
}

finalDebug().catch(console.error);
