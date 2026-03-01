#!/usr/bin/env node

/**
 * 详细页面调试脚本
 * 分析每个页面的具体组件和潜在问题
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

function log(name, message) {
  const line = `[${name}] ${message}`;
  report.push(line);
  console.log(line);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function debugDetailed(pageInfo, browser) {
  const { path: pagePath, name } = pageInfo;
  const url = `${BASE_URL}${pagePath}`;
  
  console.log('\n' + '═'.repeat(70));
  log(name, `🔍 开始详细调试: ${url}`);
  console.log('═'.repeat(70));
  
  const page = await browser.newPage();
  
  try {
    // 导航并等待加载
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    
    // 检查是否被重定向
    const currentUrl = page.url();
    if (currentUrl.includes('/login')) {
      log(name, '❌ 未登录 - 被重定向到登录页');
      await page.close();
      return { success: false };
    }
    
    // 1. 页面基本信息
    const pageInfo = await page.evaluate(() => ({
      title: document.title,
      url: window.location.href,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      documentSize: { 
        width: document.documentElement.scrollWidth, 
        height: document.documentElement.scrollHeight 
      }
    }));
    
    log(name, `📄 标题: ${pageInfo.title}`);
    log(name, `🌐 URL: ${pageInfo.url}`);
    log(name, `📐 文档尺寸: ${pageInfo.documentSize.width}x${pageInfo.documentSize.height}`);
    
    // 2. 分析页面结构
    const structure = await page.evaluate(() => {
      const main = document.querySelector('main');
      const header = document.querySelector('header');
      
      // 获取所有卡片组件
      const cards = Array.from(document.querySelectorAll('[class*="card"], [class*="Card"]')).map(el => ({
        tag: el.tagName,
        className: el.className,
        text: el.textContent?.slice(0, 50)
      }));
      
      // 获取所有按钮
      const buttons = Array.from(document.querySelectorAll('button')).map(el => ({
        text: el.textContent?.trim(),
        disabled: el.disabled,
        className: el.className?.slice(0, 50)
      }));
      
      // 获取表单元素
      const forms = Array.from(document.querySelectorAll('form')).length;
      const inputs = Array.from(document.querySelectorAll('input')).map(el => ({
        type: el.type,
        placeholder: el.placeholder,
        value: el.value?.slice(0, 20)
      }));
      
      // 获取表格
      const tables = Array.from(document.querySelectorAll('table')).map(el => ({
        rows: el.querySelectorAll('tr').length,
        hasData: el.textContent?.length > 100
      }));
      
      return {
        hasMain: !!main,
        hasHeader: !!header,
        mainClassName: main?.className,
        cardCount: cards.length,
        cards: cards.slice(0, 3),
        buttonCount: buttons.length,
        buttons: buttons.slice(0, 5),
        formCount: forms,
        inputCount: inputs.length,
        inputs: inputs.slice(0, 5),
        tableCount: tables.length,
        tables: tables.slice(0, 3)
      };
    });
    
    log(name, `📦 页面结构:`);
    log(name, `   - Header: ${structure.hasHeader ? '✅' : '❌'}`);
    log(name, `   - Main: ${structure.hasMain ? '✅' : '❌'} (${structure.mainClassName})`);
    log(name, `   - 卡片数: ${structure.cardCount}`);
    log(name, `   - 按钮数: ${structure.buttonCount}`);
    log(name, `   - 表单数: ${structure.formCount}`);
    log(name, `   - 输入框数: ${structure.inputCount}`);
    log(name, `   - 表格数: ${structure.tableCount}`);
    
    // 3. 检查样式问题
    const styleIssues = await page.evaluate(() => {
      const issues = [];
      
      // 检查溢出隐藏问题
      document.querySelectorAll('*').forEach(el => {
        const style = window.getComputedStyle(el);
        if (style.overflow === 'hidden' && el.scrollHeight > el.clientHeight + 5) {
          issues.push({
            type: 'overflow-hidden',
            element: el.tagName + (el.className ? '.' + el.className.split(' ')[0] : ''),
            message: '内容可能被截断'
          });
        }
      });
      
      // 检查零尺寸元素
      document.querySelectorAll('button, a, input').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
          issues.push({
            type: 'zero-size',
            element: el.tagName + (el.id ? '#' + el.id : ''),
            message: '元素尺寸为零'
          });
        }
      });
      
      return issues.slice(0, 5);
    });
    
    if (styleIssues.length > 0) {
      log(name, '⚠️  样式问题:');
      styleIssues.forEach(issue => {
        log(name, `   - [${issue.type}] ${issue.element}: ${issue.message}`);
      });
    } else {
      log(name, '✅ 未发现明显样式问题');
    }
    
    // 4. 检查 API 调用
    const client = await page.target().createCDPSession();
    await client.send('Network.enable');
    
    const networkRequests = [];
    client.on('Network.responseReceived', params => {
      if (params.response.url.includes('/api/')) {
        networkRequests.push({
          url: params.response.url.split('/').pop(),
          status: params.response.status
        });
      }
    });
    
    await sleep(1500);
    
    const apiCalls = networkRequests.filter(r => r.status >= 200 && r.status < 300);
    const apiErrors = networkRequests.filter(r => r.status >= 400);
    
    log(name, `🌐 API 调用:`);
    log(name, `   - 成功: ${apiCalls.length}`);
    if (apiErrors.length > 0) {
      log(name, `   - 失败: ${apiErrors.length}`);
      apiErrors.forEach(err => log(name, `     - ${err.url}: ${err.status}`));
    }
    
    // 5. 截图保存
    const screenshotPath = `debug-screenshot-${name.replace(/\s+/g, '_')}.png`;
    await page.screenshot({ 
      path: screenshotPath,
      fullPage: true 
    });
    log(name, `📸 截图已保存: ${screenshotPath}`);
    
    // 6. 高亮页面表示完成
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
        animation: slideIn 0.3s ease;
      `;
      marker.innerHTML = '✓ DevTools 调试完成';
      document.body.appendChild(marker);
      setTimeout(() => marker.remove(), 3000);
    });
    
    await sleep(500);
    await page.close();
    
    return { 
      success: true, 
      data: {
        cards: structure.cardCount,
        buttons: structure.buttonCount,
        forms: structure.formCount,
        tables: structure.tableCount,
        apiCalls: apiCalls.length,
        apiErrors: apiErrors.length
      }
    };
    
  } catch (error) {
    log(name, `❌ 错误: ${error.message}`);
    await page.close();
    return { success: false, error: error.message };
  }
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║       🔧 IoT 温度监控系统 - 详细页面调试报告                      ║');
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
    const result = await debugDetailed(pageInfo, browser);
    results.push({ ...pageInfo, ...result });
  }
  
  // 汇总报告
  console.log('\n' + '═'.repeat(70));
  console.log('                         📊 调试汇总报告');
  console.log('═'.repeat(70));
  
  const successCount = results.filter(r => r.success).length;
  console.log(`\n总计页面: ${results.length} | ✅ 成功: ${successCount} | ❌ 失败: ${results.length - successCount}`);
  
  console.log('\n📋 页面组件统计:');
  console.log('─────────────────────────────────────────────────────────────────────');
  console.log('页面名称          卡片   按钮   表单   表格   API调用  API错误');
  console.log('─────────────────────────────────────────────────────────────────────');
  
  results.filter(r => r.success).forEach(r => {
    const d = r.data;
    console.log(
      `${r.name.padEnd(16)} ${String(d.cards).padStart(4)}   ${String(d.buttons).padStart(4)}   ` +
      `${String(d.forms).padStart(4)}   ${String(d.tables).padStart(4)}   ${String(d.apiCalls).padStart(6)}   ${String(d.apiErrors).padStart(6)}`
    );
  });
  
  console.log('─────────────────────────────────────────────────────────────────────');
  
  // 保存完整报告
  const reportPath = `debug-detailed-report-${Date.now()}.log`;
  fs.writeFileSync(reportPath, report.join('\n'), 'utf8');
  console.log(`\n📄 完整报告已保存: ${reportPath}`);
  
  await browser.disconnect();
}

main().catch(error => {
  console.error('❌ 调试失败:', error.message);
  process.exit(1);
});
