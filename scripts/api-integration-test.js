#!/usr/bin/env node

/**
 * 前后端 API 联调测试脚本
 * 自动执行联调检查并生成报告
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const DEVTOOLS_PORT = 9223;
const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:3000';

// ANSI 颜色
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m'
};

function log(message, type = 'info') {
  const color = type === 'success' ? colors.green : 
                type === 'error' ? colors.red : 
                type === 'warning' ? colors.yellow : '';
  console.log(`${color}${message}${colors.reset}`);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 1. 健康检查
async function healthCheck() {
  log('\n📋 步骤 1: 服务健康检查', 'info');
  
  try {
    // 后端健康
    const backendHealth = await fetch(`${API_URL}/api/v1/health`);
    const backendData = await backendHealth.json();
    log(`  后端: ${backendData.code === 200 ? '✅' : '❌'} ${backendData.message}`, 
      backendData.code === 200 ? 'success' : 'error');
    
    // 前端可访问
    const frontendCheck = await fetch(BASE_URL);
    log(`  前端: ${frontendCheck.ok ? '✅' : '❌'} 可访问`, 
      frontendCheck.ok ? 'success' : 'error');
    
    return backendData.code === 200 && frontendCheck.ok;
  } catch (error) {
    log(`  ❌ 健康检查失败: ${error.message}`, 'error');
    return false;
  }
}

// 2. API 接口测试
async function apiTests() {
  log('\n📋 步骤 2: API 接口测试', 'info');
  
  const tests = [];
  
  // 登录测试
  try {
    const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    const loginData = await loginRes.json();
    tests.push({
      name: '登录接口',
      status: loginData.code === 200 ? 'pass' : 'fail',
      message: loginData.message
    });
    log(`  登录: ${loginData.code === 200 ? '✅' : '❌'}`, 
      loginData.code === 200 ? 'success' : 'error');
    
    if (loginData.code === 200) {
      const token = loginData.data.token;
      
      // 使用 token 测试其他接口
      const devicesRes = await fetch(`${API_URL}/api/v1/devices`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const devicesData = await devicesRes.json();
      tests.push({
        name: '设备列表',
        status: devicesData.code === 200 ? 'pass' : 'fail',
        message: `${devicesData.data?.items?.length || 0} 个设备`
      });
      log(`  设备列表: ${devicesData.code === 200 ? '✅' : '❌'} (${devicesData.data?.items?.length || 0} 个设备)`, 
        devicesData.code === 200 ? 'success' : 'error');
    }
  } catch (error) {
    tests.push({ name: 'API 测试', status: 'fail', message: error.message });
    log(`  ❌ API 测试失败: ${error.message}`, 'error');
  }
  
  return tests;
}

// 3. 前端页面测试 (使用 Puppeteer)
async function frontendTests() {
  log('\n📋 步骤 3: 前端页面测试', 'info');
  
  const results = [];
  
  try {
    const browser = await puppeteer.connect({
      browserURL: `http://localhost:${DEVTOOLS_PORT}`,
      defaultViewport: { width: 1440, height: 900 }
    });
    
    const pages = [
      { path: '/dashboard', name: '仪表盘' },
      { path: '/devices', name: '设备列表' },
      { path: '/history', name: '历史数据' },
      { path: '/alarms', name: '告警管理' },
      { path: '/settings', name: '系统设置' },
    ];
    
    for (const p of pages) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      
      await page.goto(`${BASE_URL}${p.path}`, { waitUntil: 'networkidle2' });
      await sleep(2000);
      
      const info = await page.evaluate(() => ({
        hasMain: !!document.querySelector('main'),
        contentLength: document.querySelector('main')?.innerHTML?.length || 0
      }));
      
      const status = !info.hasMain ? 'fail' : 
                     info.contentLength < 200 ? 'warning' : 'pass';
      
      results.push({
        name: p.name,
        status,
        errors: errors.length,
        contentLength: info.contentLength
      });
      
      const icon = status === 'pass' ? '✅' : status === 'warning' ? '⚠️' : '❌';
      log(`  ${p.name}: ${icon}`, status);
      
      await page.close();
    }
    
    await browser.disconnect();
  } catch (error) {
    log(`  ❌ 前端测试失败: ${error.message}`, 'error');
  }
  
  return results;
}

// 4. 生成报告
function generateReport(health, apiResults, frontendResults) {
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total: apiResults.length + frontendResults.length,
      passed: [...apiResults, ...frontendResults].filter(r => r.status === 'pass').length,
      failed: [...apiResults, ...frontendResults].filter(r => r.status === 'fail').length,
      warnings: [...apiResults, ...frontendResults].filter(r => r.status === 'warning').length
    },
    health,
    api: apiResults,
    frontend: frontendResults
  };
  
  const reportPath = path.join(process.cwd(), '_bmad-output', `api-integration-report-${Date.now()}.json`);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  return reportPath;
}

// 主函数
async function main() {
  log('╔══════════════════════════════════════════════════════════╗');
  log('║        前后端 API 联调测试                               ║');
  log('╚══════════════════════════════════════════════════════════╝');
  
  // 1. 健康检查
  const health = await healthCheck();
  if (!health) {
    log('\n❌ 服务健康检查失败，请确保前后端服务已启动', 'error');
    process.exit(1);
  }
  
  // 2. API 测试
  const apiResults = await apiTests();
  
  // 3. 前端测试
  const frontendResults = await frontendTests();
  
  // 4. 生成报告
  const reportPath = generateReport(health, apiResults, frontendResults);
  
  // 5. 汇总
  log('\n══════════════════════════════════════════════════════════', 'info');
  log('                      测试结果汇总', 'info');
  log('══════════════════════════════════════════════════════════', 'info');
  
  const total = apiResults.length + frontendResults.length;
  const passed = [...apiResults, ...frontendResults].filter(r => r.status === 'pass').length;
  const failed = [...apiResults, ...frontendResults].filter(r => r.status === 'fail').length;
  
  log(`\n总计: ${total} 项测试`, 'info');
  log(`  ✅ 通过: ${passed}`, 'success');
  log(`  ❌ 失败: ${failed}`, failed > 0 ? 'error' : 'info');
  
  if (failed === 0) {
    log('\n🎉 所有测试通过！', 'success');
  } else {
    log(`\n⚠️  有 ${failed} 项测试失败，请查看报告`, 'warning');
  }
  
  log(`\n📄 报告已保存: ${reportPath}`, 'info');
}

main().catch(error => {
  console.error('测试失败:', error);
  process.exit(1);
});
