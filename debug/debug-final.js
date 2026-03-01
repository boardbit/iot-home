#!/usr/bin/env node

/**
 * IoT 温度监控系统 - 最终调试
 * 使用 Chrome DevTools MCP 检查所有页面
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');

const DEVTOOLS_PORT = 9223;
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
  const apiCalls = [];
  
  // 监听错误
  page.on('pageerror', err => {
    errors.push({ type: 'page', message: err.message });
    console.log('❌ 页面错误:', err.message);
  });
  
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push({ type: 'console', message: msg.text() });
      console.log('❌ 控制台:', msg.text().slice(0, 100));
    }
  });
  
  // 监听 API 调用
  const client = await page.target().createCDPSession();
  await client.send('Network.enable');
  client.on('Network.responseReceived', params => {
    if (params.response.url.includes('/api/') || params.response.url.includes('localhost:3000')) {
      apiCalls.push({
        url: params.response.url,
        status: params.response.status
      });
    }
  });
  
  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(3000);
    
    // 检查是否被重定向
    const currentUrl = page.url();
    if (currentUrl.includes('/login')) {
      log(name, '⚠️  被重定向到登录页');
      await page.close();
      return { success: false, error: '未登录' };
    }
    
    // 获取页面信息
    const pageData = await page.evaluate(() => ({
      title: document.title,
      url: window.location.href,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      documentSize: { 
        width: document.documentElement.scrollWidth, 
        height: document.documentElement.scrollHeight 
      },
      hasHeader: !!document.querySelector('header'),
      hasMain: !!document.querySelector('main'),
      mainContentLength: document.querySelector('main')?.innerHTML?.length || 0,
      buttons: document.querySelectorAll('button').length,
      inputs: document.querySelectorAll('input').length,
      tables: document.querySelectorAll('table').length,
    }));
    
    log(name, `📄 标题: ${pageData.title}`);
    log(name, `📐 尺寸: ${pageData.documentSize.width}x${pageData.documentSize.height}`);
    log(name, `📦 Header: ${pageData.hasHeader ? '✅' : '❌'} | Main: ${pageData.hasMain ? '✅' : '❌'} (${pageData.mainContentLength} 字符)`);
    log(name, `🎛️  按钮: ${pageData.buttons} | 输入框: ${pageData.inputs} | 表格: ${pageData.tables}`);
    
    // API 调用统计
    const successCalls = apiCalls.filter(a => a.status >= 200 && a.status < 300);
    const errorCalls = apiCalls.filter(a => a.status >= 400);
    
    if (apiCalls.length > 0) {
      log(name, `🌐 API: ${successCalls.length} 成功, ${errorCalls.length} 失败`);
      errorCalls.slice(0, 2).forEach(e => {
        log(name, `   ❌ ${e.url.split('/').pop()}: ${e.status}`);
      });
    }
    
    // 检查错误
    if (errors.length > 0) {
      log(name, `⚠️  JS 错误: ${errors.length} 个`);
      errors.slice(0, 2).forEach(e => {
        log(name, `   - ${e.message.slice(0, 80)}`);
      });
    }
    
    // 截图
    const screenshotPath = `debug-final-${name.replace(/\s+/g, '_')}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: true });
    log(name, `📸 截图: ${screenshotPath}`);
    
    // 高亮页面
    await page.evaluate(() => {
      const marker = document.createElement('div');
      marker.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #22c55e, #16a34a);
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-family: system-ui, sans-serif;
        font-size: 14px;
        font-weight: 600;
        z-index: 99999;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      `;
      marker.innerHTML = '✓ DevTools 检查完成';
      document.body.appendChild(marker);
      setTimeout(() => marker.remove(), 3000);
    });
    
    await page.close();
    
    return { 
      success: true, 
      hasContent: pageData.mainContentLength > 200,
      errors: errors.length,
      apiCalls: apiCalls.length,
      apiErrors: errorCalls.length
    };
    
  } catch (error) {
    log(name, `❌ 错误: ${error.message}`);
    await page.close();
    return { success: false, error: error.message };
  }
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║       🔧 IoT 温度监控系统 - Chrome DevTools 最终调试              ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log('');
  
  const browser = await puppeteer.connect({
    browserURL: `http://localhost:${DEVTOOLS_PORT}`,
    defaultViewport: { width: 1440, height: 900 }
  });
  
  console.log('✅ 已连接到 Chrome DevTools');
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
  
  if (withErrors.length > 0) {
    console.log('\n⚠️  需要关注的页面:');
    withErrors.forEach(r => {
      console.log(`  - ${r.name}: ${r.errors} JS错误, ${r.apiErrors} API错误`);
    });
  } else {
    console.log('\n✅ 所有页面检查通过，无错误！');
  }
  
  // 保存报告
  const reportPath = `debug-final-report-${Date.now()}.log`;
  fs.writeFileSync(reportPath, report.join('\n'), 'utf8');
  console.log(`\n📄 报告: ${reportPath}`);
  
  await browser.disconnect();
}

main().catch(error => {
  console.error('❌ 调试失败:', error.message);
  process.exit(1);
});
