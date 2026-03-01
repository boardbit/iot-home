#!/usr/bin/env node

/**
 * IoT 温度监控系统 - Chrome DevTools 调试会话
 * 
 * 此脚本会:
 * 1. 启动 Chrome（如果未运行）
 * 2. 等待用户登录
 * 3. 调试所有落地页
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const readline = require('readline');

const DEVTOOLS_PORT = 9223;
const BASE_URL = 'http://localhost:5173';

const PAGES_TO_DEBUG = [
  { path: '/dashboard', name: '仪表盘', selector: 'main, .dashboard, [class*="dashboard"]' },
  { path: '/devices', name: '设备列表', selector: 'main, .devices, [class*="device"]' },
  { path: '/devices/register', name: '设备注册', selector: 'main, .register, form' },
  { path: '/devices/1', name: '设备详情', selector: 'main, .detail, [class*="detail"]' },
  { path: '/history', name: '历史数据', selector: 'main, .history, [class*="history"]' },
  { path: '/alarms', name: '告警管理', selector: 'main, .alarms, [class*="alarm"]' },
  { path: '/settings', name: '系统设置', selector: 'main, .settings, [class*="setting"]' },
  { path: '/users', name: '用户管理', selector: 'main, .users, [class*="user"]' },
  { path: '/profile', name: '个人资料', selector: 'main, .profile, [class*="profile"]' },
];

let report = [];
let browser = null;

function log(section, message) {
  const timestamp = new Date().toLocaleTimeString();
  const line = `[${timestamp}] [${section}] ${message}`;
  report.push(line);
  console.log(line);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function checkChromeRunning() {
  try {
    const response = await fetch(`http://localhost:${DEVTOOLS_PORT}/json/version`);
    return response.ok;
  } catch {
    return false;
  }
}

async function launchChrome() {
  console.log('🚀 正在启动 Chrome...');
  browser = await puppeteer.launch({
    headless: false,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: [
      '--remote-debugging-port=9223',
      '--no-first-run',
      '--no-default-browser-check'
    ],
    userDataDir: '/tmp/chrome-devtools-iot-' + Date.now()
  });
  
  // 打开登录页
  const page = await browser.newPage();
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
  console.log('✅ Chrome 已启动并打开登录页');
}

async function waitForEnter(prompt) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise(resolve => {
    rl.question(prompt, () => {
      rl.close();
      resolve();
    });
  });
}

async function debugPage(pageInfo) {
  const { path: pagePath, name, selector } = pageInfo;
  const fullUrl = `${BASE_URL}${pagePath}`;
  
  log(name, '━'.repeat(60));
  log(name, `🌐 URL: ${fullUrl}`);
  
  try {
    // 连接到现有 Chrome
    if (!browser) {
      browser = await puppeteer.connect({
        browserURL: `http://localhost:${DEVTOOLS_PORT}`,
        defaultViewport: null
      });
    }
    
    // 查找或创建页面
    const pages = await browser.pages();
    let page = pages.find(p => p.url().includes(pagePath)) || pages[0];
    
    // 导航到目标页面
    await page.goto(fullUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    
    // 检查是否被重定向到登录页
    const currentUrl = page.url();
    if (currentUrl.includes('/login')) {
      log(name, '⚠️  被重定向到登录页 - 请先登录');
      return { success: false, error: '未登录' };
    }
    
    // 获取页面信息
    const pageData = await page.evaluate(() => ({
      title: document.title,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      documentSize: { 
        width: document.documentElement.scrollWidth, 
        height: document.documentElement.scrollHeight 
      }
    }));
    
    log(name, `📄 标题: ${pageData.title}`);
    log(name, `📐 视口: ${pageData.viewport.width}x${pageData.viewport.height}`);
    
    // 检查主元素
    const selectors = selector.split(',').map(s => s.trim());
    let foundElement = null;
    let usedSelector = '';
    
    for (const sel of selectors) {
      foundElement = await page.$(sel);
      if (foundElement) {
        usedSelector = sel;
        break;
      }
    }
    
    if (foundElement) {
      const info = await foundElement.evaluate(el => {
        const computed = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          tagName: el.tagName,
          className: el.className,
          rect: { width: rect.width, height: rect.height, x: rect.x, y: rect.y },
          styles: {
            display: computed.display,
            visibility: computed.visibility,
            opacity: computed.opacity,
            overflow: computed.overflow,
            backgroundColor: computed.backgroundColor
          }
        };
      });
      
      log(name, `📦 主元素: ${info.tagName}${info.className ? '.' + info.className.split(' ').slice(0, 3).join('.') : ''}`);
      log(name, `📐 尺寸: ${info.rect.width.toFixed(0)}x${info.rect.height.toFixed(0)}`);
      
      // 检查问题
      const issues = [];
      if (info.styles.display === 'none') issues.push('display: none');
      if (info.styles.visibility === 'hidden') issues.push('visibility: hidden');
      if (parseFloat(info.styles.opacity) === 0) issues.push('opacity: 0');
      if (info.rect.width === 0 || info.rect.height === 0) issues.push('零尺寸');
      
      if (issues.length > 0) {
        log(name, '⚠️  问题: ' + issues.join(', '));
      } else {
        log(name, '✅ 检查通过');
      }
      
      // 高亮元素
      await foundElement.evaluate(el => {
        el.style.outline = '3px solid #22c55e';
        el.style.outlineOffset = '2px';
        setTimeout(() => { el.style.outline = ''; el.style.outlineOffset = ''; }, 2000);
      });
      
    } else {
      log(name, `⚠️  未找到元素: ${selector}`);
    }
    
    // 捕获控制台错误
    const logs = await page.evaluate(() => {
      const errors = [];
      const origError = console.error;
      console.error = (...args) => {
        errors.push(args.join(' '));
        origError.apply(console, args);
      };
      return errors;
    });
    
    if (logs.length > 0) {
      log(name, '⚠️  控制台错误: ' + logs.length + ' 条');
    }
    
    return { success: true };
    
  } catch (error) {
    log(name, `❌ 错误: ${error.message}`);
    return { success: false, error: error.message };
  }
}

async function runDebug() {
  console.log('');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║        IoT 温度监控系统 - Chrome DevTools 调试           ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log('');
  
  // 检查 Chrome 是否运行
  const isRunning = await checkChromeRunning();
  
  if (!isRunning) {
    await launchChrome();
    console.log('');
    await waitForEnter('请在 Chrome 中完成登录，然后按 Enter 键继续...');
  } else {
    console.log('✅ Chrome DevTools 已连接');
    await waitForEnter('请确保已登录，然后按 Enter 键开始调试...');
  }
  
  console.log('');
  console.log('🔍 开始调试所有页面...');
  console.log('');
  
  // 调试所有页面
  const results = [];
  for (const pageInfo of PAGES_TO_DEBUG) {
    const result = await debugPage(pageInfo);
    results.push({ ...pageInfo, ...result });
    await sleep(1000);
  }
  
  // 生成报告
  console.log('');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║                      调试报告总结                         ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log('');
  
  const successCount = results.filter(r => r.success).length;
  const failCount = results.length - successCount;
  
  console.log(`总计: ${results.length} 个页面`);
  console.log(`  ✅ 成功: ${successCount}`);
  console.log(`  ❌ 失败: ${failCount}`);
  console.log('');
  
  if (failCount > 0) {
    console.log('失败页面:');
    results.filter(r => !r.success).forEach(r => {
      console.log(`  - ${r.name} (${r.path}): ${r.error}`);
    });
    console.log('');
  }
  
  // 保存报告
  const reportPath = 'debug-report-' + new Date().toISOString().replace(/[:.]/g, '-') + '.log';
  fs.writeFileSync(reportPath, report.join('\n'), 'utf8');
  console.log(`📄 报告已保存: ${reportPath}`);
  
  if (browser) {
    await browser.disconnect();
  }
}

runDebug().catch(error => {
  console.error('❌ 调试失败:', error.message);
  process.exit(1);
});
