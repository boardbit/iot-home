#!/usr/bin/env node

/**
 * IoT 温度监控系统 - Chrome DevTools 调试会话 V2
 * 端口: 9222
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');

const DEVTOOLS_PORT = 9222;
const BASE_URL = 'http://localhost:5173';

const PAGES = [
  { path: '/dashboard', name: '仪表盘' },
  { path: '/devices', name: '设备列表' },
  { path: '/devices/register', name: '设备注册' },
  { path: '/devices/1', name: '设备详情' },
  { path: '/history', name: '历史数据' },
  { path: '/alarms', name: '告警管理' },
  { path: '/settings', name: '系统设置' },
  { path: '/users', name: '用户管理' },
  { path: '/profile', name: '个人资料' },
];

let report = [];

function log(section, message) {
  const line = `[${section}] ${message}`;
  report.push(line);
  console.log(line);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function debugPage(pageInfo, browser) {
  const { path: pagePath, name } = pageInfo;
  const url = `${BASE_URL}${pagePath}`;
  
  console.log('\n' + '═'.repeat(70));
  log(name, `🔍 调试: ${url}`);
  console.log('═'.repeat(70));
  
  const page = await browser.newPage();
  const errors = [];
  const networkErrors = [];
  
  // 监听错误
  page.on('pageerror', err => {
    errors.push({ type: 'page', message: err.message, stack: err.stack });
    console.log('❌ 页面错误:', err.message);
  });
  
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push({ type: 'console', message: msg.text() });
      console.log('❌ 控制台错误:', msg.text());
    }
  });
  
  // 监听网络请求
  const client = await page.target().createCDPSession();
  await client.send('Network.enable');
  client.on('Network.responseReceived', params => {
    if (params.response.status >= 400) {
      networkErrors.push({
        url: params.response.url,
        status: params.response.status
      });
    }
  });
  
  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(3000);
    
    // 检查是否被重定向到登录页
    const currentUrl = page.url();
    if (currentUrl.includes('/login')) {
      log(name, '⚠️  被重定向到登录页 - 请先登录');
      await page.close();
      return { success: false, error: '未登录' };
    }
    
    // 获取页面信息
    const pageInfo = await page.evaluate(() => ({
      title: document.title,
      url: window.location.href,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      documentSize: { 
        width: document.documentElement.scrollWidth, 
        height: document.documentElement.scrollHeight 
      },
      hasContent: document.querySelector('main')?.innerHTML?.length > 200
    }));
    
    log(name, `📄 标题: ${pageInfo.title}`);
    log(name, `📐 尺寸: ${pageInfo.documentSize.width}x${pageInfo.documentSize.height}`);
    log(name, `📦 有内容: ${pageInfo.hasContent ? '✅' : '❌'}`);
    
    // 检查 API 错误（特别是数据库相关）
    const apiErrors = networkErrors.filter(e => 
      e.url.includes('/api/') || e.url.includes('localhost:3000')
    );
    
    if (apiErrors.length > 0) {
      log(name, '⚠️  API 错误:');
      apiErrors.forEach(e => log(name, `   - ${e.url.split('/').pop()}: ${e.status}`));
    }
    
    // JavaScript 错误
    if (errors.length > 0) {
      log(name, '⚠️  JS 错误:');
      errors.slice(0, 3).forEach(e => {
        log(name, `   - ${e.message.slice(0, 80)}`);
      });
    }
    
    // 截图
    const screenshotPath = `debug-v2-${name.replace(/\s+/g, '_')}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: true });
    log(name, `📸 截图: ${screenshotPath}`);
    
    await page.close();
    
    return { 
      success: true, 
      hasContent: pageInfo.hasContent,
      errors: errors.length,
      apiErrors: apiErrors.length
    };
    
  } catch (error) {
    log(name, `❌ 错误: ${error.message}`);
    await page.close();
    return { success: false, error: error.message };
  }
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║       🔧 IoT 温度监控系统 - Chrome DevTools 调试 V2              ║');
  console.log('║                      端口: 9222                                  ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log('');
  
  const browser = await puppeteer.connect({
    browserURL: `http://127.0.0.1:${DEVTOOLS_PORT}`,
    defaultViewport: { width: 1440, height: 900 }
  });
  
  console.log('✅ 已连接到 Chrome DevTools (127.0.0.1:9222)');
  console.log('');
  
  const results = [];
  for (const pageInfo of PAGES) {
    const result = await debugPage(pageInfo, browser);
    results.push({ ...pageInfo, ...result });
  }
  
  // 汇总
  console.log('\n' + '═'.repeat(70));
  console.log('                         📊 调试汇总');
  console.log('═'.repeat(70));
  
  const successCount = results.filter(r => r.success).length;
  const withErrors = results.filter(r => r.errors > 0 || r.apiErrors > 0);
  
  console.log(`\n总计: ${results.length} 个页面`);
  console.log(`  ✅ 成功: ${successCount}`);
  console.log(`  ❌ 失败: ${results.length - successCount}`);
  console.log(`  ⚠️  有错误: ${withErrors.length}`);
  
  if (withErrors.length > 0) {
    console.log('\n需要关注的页面:');
    withErrors.forEach(r => {
      console.log(`  - ${r.name}: ${r.errors} JS错误, ${r.apiErrors} API错误`);
    });
  }
  
  // 保存报告
  const reportPath = `debug-report-v2-${Date.now()}.log`;
  fs.writeFileSync(reportPath, report.join('\n'), 'utf8');
  console.log(`\n📄 报告: ${reportPath}`);
  
  await browser.disconnect();
}

main().catch(error => {
  console.error('❌ 调试失败:', error.message);
  process.exit(1);
});
