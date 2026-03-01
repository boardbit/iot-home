#!/usr/bin/env node

/**
 * Debug All Pages Script
 * 
 * 登录后调试所有落地页的全面分析工具
 * 
 * Usage:
 *   node debug-all-pages.js
 * 
 * 环境变量:
 *   CHROME_PORT - Chrome远程调试端口 (默认: 9223)
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const DEVTOOLS_PORT = process.env.CHROME_PORT || 9223;
const BASE_URL = 'http://localhost:5173';

// 需要调试的页面列表
const PAGES_TO_DEBUG = [
  { path: '/dashboard', name: '仪表盘', selector: '.dashboard-container, [class*="dashboard"], main' },
  { path: '/devices', name: '设备列表', selector: '.devices-container, [class*="device"], main' },
  { path: '/devices/register', name: '设备注册', selector: '.register-container, [class*="register"], main' },
  { path: '/devices/1', name: '设备详情', selector: '.device-detail, [class*="detail"], main' },
  { path: '/history', name: '历史数据', selector: '.history-container, [class*="history"], main' },
  { path: '/alarms', name: '告警管理', selector: '.alarms-container, [class*="alarm"], main' },
  { path: '/settings', name: '系统设置', selector: '.settings-container, [class*="setting"], main' },
  { path: '/users', name: '用户管理', selector: '.users-container, [class*="user"], main' },
  { path: '/profile', name: '个人资料', selector: '.profile-container, [class*="profile"], main' },
];

// 输出报告
let report = [];

function log(section, message) {
  const line = `[${section}] ${message}`;
  report.push(line);
  console.log(line);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function debugPage(browser, pageInfo) {
  const { path: pagePath, name, selector } = pageInfo;
  const fullUrl = `${BASE_URL}${pagePath}`;
  
  log(name, '━'.repeat(60));
  log(name, `🌐 调试页面: ${fullUrl}`);
  
  try {
    // 创建新页面
    const page = await browser.newPage();
    
    // 导航到页面
    await page.goto(fullUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000); // 等待页面完全渲染
    
    // 检查页面标题
    const title = await page.title();
    log(name, `📄 页面标题: ${title}`);
    
    // 检查页面是否被重定向到登录页
    const currentUrl = page.url();
    if (currentUrl.includes('/login')) {
      log(name, '⚠️  页面被重定向到登录页 - 请确保已登录');
      await page.close();
      return { success: false, error: '未登录' };
    }
    
    // 获取页面整体信息
    const pageInfo = await page.evaluate(() => {
      return {
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        },
        documentSize: {
          width: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight
        },
        userAgent: navigator.userAgent
      };
    });
    
    log(name, `📐 视口尺寸: ${pageInfo.viewport.width}x${pageInfo.viewport.height}`);
    log(name, `📄 文档尺寸: ${pageInfo.documentSize.width}x${pageInfo.documentSize.height}`);
    
    // 调试主容器元素
    const mainElement = await page.$(selector.split(',')[0].trim());
    if (mainElement) {
      const elementInfo = await mainElement.evaluate(el => {
        const computed = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        
        return {
          tagName: el.tagName,
          id: el.id,
          className: el.className,
          dimensions: {
            width: rect.width,
            height: rect.height,
            x: rect.x,
            y: rect.y
          },
          styles: {
            display: computed.display,
            position: computed.position,
            visibility: computed.visibility,
            opacity: computed.opacity,
            backgroundColor: computed.backgroundColor,
            overflow: computed.overflow,
            overflowX: computed.overflowX,
            overflowY: computed.overflowY
          }
        };
      });
      
      log(name, `📦 主容器: ${elementInfo.tagName}${elementInfo.className ? '.' + elementInfo.className.split(' ').join('.') : ''}`);
      log(name, `📐 容器尺寸: ${elementInfo.dimensions.width.toFixed(0)}x${elementInfo.dimensions.height.toFixed(0)}`);
      
      // 检查常见问题
      const issues = [];
      if (elementInfo.styles.display === 'none') issues.push('display: none');
      if (elementInfo.styles.visibility === 'hidden') issues.push('visibility: hidden');
      if (parseFloat(elementInfo.styles.opacity) === 0) issues.push('opacity: 0');
      if (elementInfo.dimensions.width === 0) issues.push('宽度为0');
      if (elementInfo.dimensions.height === 0) issues.push('高度为0');
      if (elementInfo.styles.overflow === 'hidden' && elementInfo.dimensions.height < 100) {
        issues.push('内容可能被截断 (overflow: hidden + 高度不足)');
      }
      
      if (issues.length > 0) {
        log(name, '⚠️  发现问题:');
        issues.forEach(issue => log(name, `   - ${issue}`));
      } else {
        log(name, '✅ 主容器检查通过');
      }
    } else {
      log(name, `⚠️  未找到主容器元素: ${selector}`);
    }
    
    // 检查页面错误
    const logs = await page.evaluate(() => {
      return {
        errors: window.__consoleErrors || [],
        warnings: window.__consoleWarnings || []
      };
    });
    
    // 检查网络错误
    const client = await page.target().createCDPSession();
    await client.send('Network.enable');
    const networkLogs = [];
    client.on('Network.responseReceived', params => {
      if (params.response.status >= 400) {
        networkLogs.push(`${params.response.status} ${params.response.url}`);
      }
    });
    
    await sleep(1000);
    
    if (networkLogs.length > 0) {
      log(name, '⚠️  网络错误:');
      networkLogs.slice(0, 5).forEach(err => log(name, `   - ${err}`));
    }
    
    // 高亮页面以标记已调试
    await page.evaluate(() => {
      const marker = document.createElement('div');
      marker.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        background: #22c55e;
        color: white;
        padding: 8px 16px;
        border-radius: 4px;
        font-family: monospace;
        font-size: 12px;
        z-index: 99999;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      `;
      marker.textContent = '✓ DevTools 已检查';
      document.body.appendChild(marker);
      setTimeout(() => marker.remove(), 2000);
    });
    
    await sleep(1000);
    await page.close();
    
    log(name, '✅ 调试完成');
    return { success: true };
    
  } catch (error) {
    log(name, `❌ 错误: ${error.message}`);
    return { success: false, error: error.message };
  }
}

async function main() {
  console.log('🔧 IoT 温度监控系统 - 登录后页面全面调试');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log('请确保:');
  console.log('  1. Chrome 已启动远程调试 (端口 9223)');
  console.log('  2. 前端服务运行在 http://localhost:5173');
  console.log('  3. 您已经手动登录到系统');
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  
  try {
    // 连接到 Chrome
    const browser = await puppeteer.connect({
      browserURL: `http://localhost:${DEVTOOLS_PORT}`,
      defaultViewport: null
    });
    
    console.log('✅ 已连接到 Chrome DevTools');
    console.log('');
    
    // 调试所有页面
    const results = [];
    for (const pageInfo of PAGES_TO_DEBUG) {
      const result = await debugPage(browser, pageInfo);
      results.push({ ...pageInfo, ...result });
      console.log('');
    }
    
    // 生成报告
    console.log('');
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║                    调试报告总结                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝');
    console.log('');
    
    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;
    
    console.log(`总计: ${results.length} 个页面`);
    console.log(`  ✅ 成功: ${successCount}`);
    console.log(`  ❌ 失败: ${failCount}`);
    console.log('');
    
    if (failCount > 0) {
      console.log('失败的页面:');
      results.filter(r => !r.success).forEach(r => {
        console.log(`  - ${r.name}: ${r.error}`);
      });
    }
    
    // 保存报告到文件
    const reportPath = path.join(process.cwd(), 'debug-report.log');
    fs.writeFileSync(reportPath, report.join('\n'), 'utf8');
    console.log('');
    console.log(`📄 完整报告已保存: ${reportPath}`);
    
    await browser.disconnect();
    
  } catch (error) {
    console.error(`❌ 连接失败: ${error.message}`);
    console.error('');
    console.error('请确保 Chrome 已启动远程调试:');
    console.error('  /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \\');
    console.error('    --remote-debugging-port=9223 \\');
    console.error('    --user-data-dir=/tmp/chrome-devtools');
    process.exit(1);
  }
}

main();
