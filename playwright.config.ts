/**
 * Playwright E2E 测试配置
 * 
 * 测试范围:
 * - 端到端用户流程
 * - 跨页面导航
 * - 实时数据更新
 * - 响应式布局
 */

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/tests',
  
  /* 测试文件匹配模式 */
  testMatch: ['**/*.spec.ts'],
  
  /* 测试超时时间 */
  timeout: 30 * 1000,
  
  /* 全局 expect 超时 */
  expect: {
    timeout: 5000,
  },
  
  /* 并发工作线程数 */
  workers: process.env.CI ? 1 : undefined,
  
  /* 重试次数 */
  retries: process.env.CI ? 2 : 0,
  
  /* 报告器配置 */
  reporter: [
    ['html', { outputFolder: 'e2e/report' }],
    ['list'],
  ],
  
  /* 共享配置 */
  use: {
    /* 基础 URL */
    baseURL: 'http://localhost:5173',
    
    /* 跟踪记录 (仅在失败时保留) */
    trace: 'retain-on-failure',
    
    /* 截图 (仅在失败时保留) */
    screenshot: 'only-on-failure',
    
    /* 视频录制 (仅在失败时保留) */
    video: 'retain-on-failure',
    
    /* 视口大小 */
    viewport: { width: 1280, height: 720 },
    
    /* 动作超时 */
    actionTimeout: 0,
    
    /* 忽略 HTTPS 错误 */
    ignoreHTTPSErrors: true,
  },
  
  /* 项目配置 - 多浏览器/多设备测试 */
  projects: [
    // 桌面端 Chrome
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    
    // 桌面端 Firefox
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    
    // 桌面端 Safari
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    
    // 移动端 - iPhone
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    
    // 移动端 - Android
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },
    
    // 平板 - iPad
    {
      name: 'Tablet',
      use: { ...devices['iPad (gen 7)'] },
    },
  ],
  
  /* 本地开发服务器配置 */
  webServer: [
    // 前端服务
    {
      command: 'cd web && npm run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
    // 后端服务
    {
      command: 'cd backend && npm run dev',
      url: 'http://localhost:3000/api/v1/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
  ],
});
