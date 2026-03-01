const puppeteer = require('puppeteer');

const PAGES = [
  { name: 'Dashboard', path: '/' },
  { name: 'Devices', path: '/devices' },
  { name: 'Device Detail', path: '/devices/TH001' },
  { name: 'Alarms', path: '/alarms' },
  { name: 'History', path: '/history' },
  { name: 'Settings', path: '/settings' },
];

async function debugWithRealLogin() {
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
        status: res.status(),
        url: res.url().replace('http://localhost:3000', '')
      });
    }
  });
  
  // Step 1: Login via API
  console.log('Logging in via API...');
  const loginResult = await page.evaluate(async () => {
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'admin123' })
      });
      const data = await res.json();
      if (data.code === 200) {
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('auth-storage', JSON.stringify({
          state: {
            token: data.data.token,
            user: data.data.user,
            isAuthenticated: true
          },
          version: 0
        }));
        return { success: true, user: data.data.user.username };
      }
      return { success: false, error: data.message };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });
  
  if (!loginResult.success) {
    console.log('Login failed:', loginResult.error);
    await browser.close();
    return;
  }
  
  console.log(`✅ Logged in as ${loginResult.user}`);
  
  // Step 2: Reload to apply auth state
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 3000));
  
  // Verify login
  const isLoggedIn = await page.evaluate(() => 
    document.body.innerText.includes('admin') && 
    !document.body.innerText.includes('管理员登录')
  );
  
  if (!isLoggedIn) {
    console.log('❌ Auth not applied after reload');
    console.log('Page content:', await page.evaluate(() => document.body.innerText.substring(0, 200)));
    await browser.close();
    return;
  }
  
  console.log('✅ Authentication verified\n');
  
  // Test pages
  console.log('='.repeat(75));
  console.log('🔍 Page Testing');
  console.log('='.repeat(75));
  
  const results = [];
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 ${pageInfo.name}`);
    console.log('-'.repeat(75));
    
    const startIdx = networkLog.length;
    
    await page.goto(`http://localhost:5173${pageInfo.path}`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 4000));
    
    const currentUrl = page.url();
    const pageApis = networkLog.slice(startIdx);
    
    console.log(`  URL: ${currentUrl.replace('http://localhost:5173', '') || '/'}`);
    console.log(`  API Calls: ${pageApis.length}`);
    
    pageApis.forEach(api => {
      const icon = api.status >= 400 ? '❌' : '✅';
      const url = api.url.length > 50 ? api.url.substring(0, 47) + '...' : api.url;
      console.log(`    ${icon} ${api.status} ${url}`);
    });
    
    if (pageApis.length === 0) {
      console.log('    ℹ️ No API calls (using mock data)');
    }
    
    results.push({
      name: pageInfo.name,
      apis: pageApis.length,
      errors: pageApis.filter(a => a.status >= 400).length
    });
  }
  
  // Summary
  console.log('\n' + '='.repeat(75));
  console.log('📊 FINAL SUMMARY');
  console.log('='.repeat(75));
  console.log('\n┌─────────────────────┬─────────┬─────────┐');
  console.log('│ Page                │ APIs    │ Errors  │');
  console.log('├─────────────────────┼─────────┼─────────┤');
  results.forEach(r => {
    const icon = r.errors > 0 ? '⚠️ ' : '✅';
    console.log(`│ ${icon} ${r.name.padEnd(19)} │ ${String(r.apis).padStart(7)} │ ${String(r.errors).padStart(7)} │`);
  });
  console.log('└─────────────────────┴─────────┴─────────┘');
  
  // Save final screenshot
  await page.screenshot({ path: '/tmp/final-dashboard.png' });
  console.log('\n📸 Screenshot saved: /tmp/final-dashboard.png');
  
  await browser.close();
}

debugWithRealLogin().catch(console.error);
