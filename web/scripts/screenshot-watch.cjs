#!/usr/bin/env node

/**
 * 前端开发自动截图监控脚本
 *
 * 功能：
 * 1. 监控 src 目录文件变更
 * 2. 延迟后自动截图验证
 * 3. 保存到 docs/screenshot/
 *
 * 使用：
 *   node scripts/screenshot-watch.js [url] [delay]
 *
 * 示例：
 *   node scripts/screenshot-watch.js http://localhost:5173 5000
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// 配置
const DEFAULT_URL = 'http://localhost:5173';
const DEFAULT_DELAY = 5000; // 5秒延迟，等待编译和渲染
const SRC_DIR = path.resolve(__dirname, '../src');
const SCREENSHOT_SCRIPT = path.resolve(__dirname, '../../.agents/skills/puppeteer-screenshot/scripts/puppeteer-screenshot.js');

const url = process.argv[2] || DEFAULT_URL;
const delay = parseInt(process.argv[3]) || DEFAULT_DELAY;

// 防抖控制
let screenshotTimer = null;
let isTakingScreenshot = false;

// 执行截图
function takeScreenshot() {
  if (isTakingScreenshot) {
    console.log('⏳ Screenshot in progress, skipping...');
    return;
  }

  isTakingScreenshot = true;
  console.log(`\n📸 Taking screenshot of ${url}...`);

  const child = spawn('node', [SCREENSHOT_SCRIPT, url], {
    stdio: 'inherit',
  });

  child.on('close', (code) => {
    isTakingScreenshot = false;
    if (code === 0) {
      console.log('✅ Screenshot completed\n');
    } else {
      console.log('❌ Screenshot failed\n');
    }
  });
}

// 防抖截图
function debouncedScreenshot() {
  if (screenshotTimer) {
    clearTimeout(screenshotTimer);
  }
  console.log(`⏱️  Changes detected, screenshot in ${delay}ms...`);
  screenshotTimer = setTimeout(takeScreenshot, delay);
}

// 递归监控目录
function watchDirectory(dir) {
  fs.watch(dir, { recursive: true }, (eventType, filename) => {
    if (!filename) return;

    // 只监控特定文件类型
    const ext = path.extname(filename);
    if (!['.tsx', '.ts', '.css', '.less', '.scss'].includes(ext)) return;

    // 排除测试文件和类型定义
    if (filename.includes('.test.') || filename.includes('.spec.') || filename.endsWith('.d.ts')) return;

    console.log(`📝 File changed: ${filename}`);
    debouncedScreenshot();
  });
}

// 主函数
function main() {
  console.log('=================================');
  console.log('📸 Auto Screenshot Watch Mode');
  console.log('=================================');
  console.log(`🌐 URL: ${url}`);
  console.log(`⏱️  Delay: ${delay}ms`);
  console.log(`📁 Watching: ${SRC_DIR}`);
  console.log(`💾 Output: docs/screenshot/`);
  console.log('=================================\n');

  // 首次截图
  console.log('🚀 Taking initial screenshot...');
  setTimeout(takeScreenshot, 3000);

  // 开始监控
  watchDirectory(SRC_DIR);

  console.log('👀 Watching for changes... (Press Ctrl+C to stop)\n');
}

// 错误处理
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('SIGINT', () => {
  console.log('\n👋 Stopping screenshot watcher...');
  process.exit(0);
});

main();
