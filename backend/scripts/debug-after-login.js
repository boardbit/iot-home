const puppeteer = require('puppeteer');

const PAGES = [
  { name: 'Dashboard', path: '/' },
  { name: 'Devices', path: '/devices' },
  { name: 'Device Detail', path: '/devices/TH001' },
  { name: 'Alarms', path: '/alarms' },
  { name: 'History', path: '/history' },
  { name: 'Settings', path: '/settings' },
];

async function debugAfterLogin() {
  // 连接到已运行的 Chrome
  const browser = await puppeteer.connect({
    browserURL: 'http://localhost:9223',
    defaultViewport: { width: 1400, height: 900 }
  });
  
  const pages = await browser.pages();
  const page = pages.find(p => p.url().includes('localhost:5173')) || pages[0];
  
  console.log(`Connected to page: ${page.url()}`);
  
  // 收集网络请求
  const networkLog = [];
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.url().includes('/api/')) {
      networkLog.push({ type: 'req', method: req.method(), url: req.url() });
    }
    req.continue();
  });
  page.on('response', res => {
    if (res.url().includes('/api/')) {
      networkLog.push({ type: 'res', status: res.status(), url: res.url() });
    }
  });
  
  // 检查当前登录状态
  const authState = await page.evaluate(() => {
    const authStorage = localStorage.getItem('auth-storage');
    const token = localStorage.getItem('token');
    return {
      hasToken: !!token,
      hasAuthStorage: !!authStorage,
      url: window.location.href,
      isAuthenticated: authStorage ? JSON.parse(authStorage).state?.isAuthenticated : false
    };
  });
  
  console.log('\n🔐 Current Auth State:');
  console.log(`  URL: ${authState.url}`);
  console.log(`  Has Token: ${authState.hasToken}`);
  console.log(`  Has Auth Storage: ${authState.hasAuthStorage}`);
  console.log(`  Is Authenticated: ${authState.isAuthenticated}`);
  
  if (!authState.isAuthenticated) {
    console.log('\n⚠️ Not authenticated. Please login first.');
    await browser.disconnect();
    return;
  }
  
  console.log('\n✅ Authenticated! Starting page testing...\n');
  
  // 测试所有页面
  console.log('='.repeat(80));
  console.log('🔍 PAGE DEBUG REPORT');
  console.log('='.repeat(80));
  
  const results = [];
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 ${pageInfo.name} (${pageInfo.path})`);
    console.log('-'.repeat(80));
    
    const startIdx = networkLog.length;
    
    // 导航到页面
    await page.goto(`http://localhost:5173${pageInfo.path}`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 4000));
    
    const finalUrl = page.url();
    const pageApis = networkLog.slice(startIdx);
    
    console.log(`  Final URL: ${finalUrl}`);
    console.log(`  API Calls: ${pageApis.filter(l => l.type === 'req').length}`);
    
    // 显示请求详情
    pageApis.filter(l => l.type === 'res').forEach(api => {
      const icon = api.status >= 400 ? '❌' : '✅';
      const url = api.url.replace('http://localhost:3000', '').substring(0, 60);
      console.log(`    ${icon} ${api.status} ${url}`);
    });
    
    // 检查页面内容
    const content = await page.evaluate(() => ({
      bodyText: document.body.innerText.substring(0, 300),
      hasError: document.body.innerText.includes('错误') || document.body.innerText.includes('Error')
    }));
    
    if (content.hasError) {
      console.log('  ⚠️ Page has error text');
    }
    
    results.push({
      name: pageInfo.name,
      expectedUrl: `http://localhost:5173${pageInfo.path}`,
      actualUrl: finalUrl,
      apiCalls: pageApis.filter(l => l.type === 'req').length,
      success: pageApis.filter(l => l.type === 'res' && l.status < 400).length,
      errors: pageApis.filter(l => l.type === 'res' && l.status >= 400).length
    });
  }
  
  // 最终摘要
  console.log('\n' + '='.repeat(80));
  console.log('📊 FINAL SUMMARY');
  console.log('='.repeat(80));
  
  console.log('\n┌─────────────────────┬────────────────────────┬─────────┬─────────┐');
  console.log('│ Page                │ Final URL              │ APIs    │ Errors  │');
  console.log('├─────────────────────┼────────────────────────┼─────────┼─────────┤');
  
  results.forEach(r => {
    const url = r.actualUrl.replace('http://localhost:5173', '') || '/';
    const expected = r.expectedUrl.replace('http://localhost:5173', '');
    const ok = url === expected && r.errors === 0;
    const icon = ok ? '✅' : '⚠️';
    console.log(`│ ${icon} ${r.name.padEnd(19)} │ ${url.padEnd(22)} │ ${String(r.apiCalls).padStart(7)} │ ${String(r.errors).padStart(7)} │`);
  });
  
  console.log('└─────────────────────┴────────────────────────┴─────────┴─────────┘');
  
  // 截图
  await page.screenshot({ path: '/tmp/final-debug.png', fullPage: true });
  console.log('\n📸 Screenshot saved: /tmp/final-debug.png');
  
  await browser.disconnect();
  console.log('\n✅ Debug complete!');
}

debugAfterLogin().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
