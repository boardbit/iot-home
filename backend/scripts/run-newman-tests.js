#!/usr/bin/env node

/**
 * Newman API 自动化测试运行脚本
 * 
 * Usage:
 *   node scripts/run-newman-tests.js [environment]
 * 
 * Environments:
 *   local    - 本地开发环境 (默认: http://localhost:3000)
 *   ci       - CI/CD 环境
 * 
 * Examples:
 *   node scripts/run-newman-tests.js
 *   node scripts/run-newman-tests.js local
 *   node scripts/run-newman-tests.js ci
 */

import newman from 'newman';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const environment = process.argv[2] || 'local';
const collectionPath = path.join(__dirname, '..', 'postman', 'iot-home-api-collection.json');
const environmentPath = path.join(__dirname, '..', 'postman', `environment.${environment}.json`);

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(message) {
  console.log('\n' + '='.repeat(60));
  log(message, 'bright');
  console.log('='.repeat(60));
}

// 测试结果统计
let stats = {
  total: 0,
  passed: 0,
  failed: 0,
  skipped: 0,
};

logHeader('🧪 IoT Home API 自动化测试');
log(`Environment: ${environment}`, 'blue');
log(`Collection: ${collectionPath}`, 'blue');
log(`Environment File: ${environmentPath}`, 'blue');

// 确保基础URL可以通过环境变量设置
const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';

newman.run(
  {
    collection: collectionPath,
    environment: environmentPath,
    reporters: ['cli', 'htmlextra', 'json'],
    reporter: {
      htmlextra: {
        export: path.join(__dirname, '..', 'reports', 'newman-report.html'),
        title: 'IoT Home API Test Report',
        showEnvironmentData: true,
        skipHeaders: ['Authorization'],
      },
      json: {
        export: path.join(__dirname, '..', 'reports', 'newman-report.json'),
      },
    },
    timeout: {
      request: 10000, // 10 seconds
      script: 5000,   // 5 seconds
    },
    delayRequest: 100, // 100ms between requests
    ignoreRedirects: false,
    insecure: false,
  },
  function (err, summary) {
    if (err) {
      log(`\n❌ Error running tests: ${err.message}`, 'red');
      process.exit(1);
    }

    // 统计结果
    stats.total = summary.run.stats.tests.total;
    stats.passed = summary.run.stats.tests.pending + summary.run.stats.tests.passed;
    stats.failed = summary.run.stats.tests.failed;
    stats.skipped = summary.run.stats.tests.skipped || 0;

    // 显示结果摘要
    logHeader('📊 测试结果摘要');
    
    console.log(`\n请求统计:`);
    console.log(`  总请求数: ${summary.run.stats.requests.total}`);
    console.log(`  成功: ${summary.run.stats.requests.total - summary.run.stats.requests.failed}`);
    console.log(`  失败: ${summary.run.stats.requests.failed}`);

    console.log(`\n测试断言统计:`);
    log(`  总计: ${stats.total}`, 'bright');
    log(`  ✅ 通过: ${stats.passed}`, 'green');
    
    if (stats.failed > 0) {
      log(`  ❌ 失败: ${stats.failed}`, 'red');
    }
    
    if (stats.skipped > 0) {
      log(`  ⏭️  跳过: ${stats.skipped}`, 'yellow');
    }

    // 显示失败的测试
    if (stats.failed > 0) {
      logHeader('❌ 失败的测试详情');
      
      summary.run.executions.forEach((execution) => {
        if (execution.assertions && execution.assertions.length > 0) {
          const failedAssertions = execution.assertions.filter((a) => a.error);
          
          if (failedAssertions.length > 0) {
            log(`\n${execution.item.name}:`, 'red');
            
            failedAssertions.forEach((assertion) => {
              log(`  ✗ ${assertion.assertion}: ${assertion.error.message}`, 'red');
            });
          }
        }
      });
    }

    // 显示报告位置
    logHeader('📄 测试报告');
    log(`HTML Report: ${path.join(__dirname, '..', 'reports', 'newman-report.html')}`, 'blue');
    log(`JSON Report: ${path.join(__dirname, '..', 'reports', 'newman-report.json')}`, 'blue');

    // 退出码
    if (stats.failed > 0) {
      logHeader('❌ 测试未通过');
      process.exit(1);
    } else {
      logHeader('✅ 所有测试通过');
      process.exit(0);
    }
  }
);
