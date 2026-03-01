const puppeteer = require('puppeteer');
const fs = require('fs');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

const PAGES = [
  { name: 'Dashboard', path: '/' },
  { name: 'Devices', path: '/devices' },
  { name: 'Alarms', path: '/alarms' },
];

async function debugWithScreenshots() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  
  // Capture console
  const consoleLogs = [];
  page.on('console', msg => {
    const text = msg.text();
    consoleLogs.push({ type: msg.type(), text });
    if (msg.type() === 'error') {
      console.log(`[Console Error] ${text.substring(0, 100)}`);
    }
  });
  
  // Capture network
  const networkLogs = [];
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.url().includes('/api/')) {
      networkLogs.push({ type: 'req', method: req.method(), url: req.url() });
    }
    req.continue();
  });
  page.on('response', res => {
    if (res.url().includes('/api/')) {
      networkLogs.push({ type: 'res', status: res.status(), url: res.url() });
    }
  });
  
  // Login and set token
  console.log('🔐 Setting token...');
  await page.goto('http://localhost:5173/login');
  await page.evaluate((t) => localStorage.setItem('token', t), TOKEN);
  
  // Create output directory
  const outputDir = '/tmp/puppeteer-debug';
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);
  
  for (const pageInfo of PAGES) {
    console.log(`\n📄 Testing: ${pageInfo.name}`);
    
    // Clear logs
    consoleLogs.length = 0;
    networkLogs.length = 0;
    
    // Navigate
    try {
      await page.goto(`http://localhost:5173${pageInfo.path}`, { 
        waitUntil: 'networkidle2', 
        timeout: 20000 
      });
      await new Promise(r => setTimeout(r, 3000));
    } catch (e) {
      console.log(`  Navigation issue: ${e.message}`);
    }
    
    // Screenshot
    const screenshotPath = `${outputDir}/${pageInfo.name.toLowerCase().replace(' ', '-')}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`  📸 Screenshot: ${screenshotPath}`);
    
    // Check page state
    const pageInfo2 = await page.evaluate(() => ({
      url: window.location.href,
      title: document.title,
      hasContent: document.body.innerText.length > 100
    }));
    
    console.log(`  URL: ${pageInfo2.url}`);
    console.log(`  Has content: ${pageInfo2.hasContent}`);
    console.log(`  Console errors: ${consoleLogs.filter(l => l.type === 'error').length}`);
    console.log(`  API calls: ${networkLogs.length}`);
    
    // Show API calls
    networkLogs.forEach(log => {
      if (log.type === 'res') {
        const icon = log.status >= 400 ? '❌' : '✅';
        console.log(`    ${icon} ${log.status} ${log.url.substring(0, 60)}`);
      }
    });
  }
  
  console.log('\n✅ Debug complete!');
  console.log(`Screenshots saved to: ${outputDir}/`);
  
  await browser.close();
}

debugWithScreenshots().catch(console.error);
