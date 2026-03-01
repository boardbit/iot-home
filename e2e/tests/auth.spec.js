/**
 * 认证 E2E 测试
 * Story 5.2: 功能测试
 */

import { test, expect } from '@playwright/test';

test.describe('认证功能', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('成功登录后跳转到仪表盘', async ({ page }) => {
    // 输入用户名和密码
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[placeholder="请输入密码"]', 'Admin123!');

    // 点击登录按钮
    await page.click('button:has-text("登录")');

    // 等待跳转到仪表盘
    await page.waitForURL('/dashboard');

    // 验证仪表盘元素存在
    await expect(page.locator('text=实时监控')).toBeVisible();
  });

  test('登录失败显示错误信息', async ({ page }) => {
    // 输入错误的凭据
    await page.fill('input[placeholder="请输入用户名"]', 'wronguser');
    await page.fill('input[placeholder="请输入密码"]', 'wrongpassword');

    // 点击登录按钮
    await page.click('button:has-text("登录")');

    // 验证错误信息
    await expect(page.locator('text=登录失败')).toBeVisible();
  });

  test('未登录用户访问受保护页面被重定向', async ({ page }) => {
    // 直接访问仪表盘
    await page.goto('/dashboard');

    // 验证被重定向到登录页
    await page.waitForURL('/login');
  });

  test('演示模式登录', async ({ page }) => {
    // 点击演示模式按钮
    await page.click('button:has-text("演示模式登录")');

    // 等待跳转到仪表盘
    await page.waitForURL('/dashboard');

    // 验证成功登录
    await expect(page.locator('text=实时监控')).toBeVisible();
  });
});

test.describe('用户管理', () => {
  test.beforeEach(async ({ page }) => {
    // 登录
    await page.goto('/login');
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[placeholder="请输入密码"]', 'Admin123!');
    await page.click('button:has-text("登录")');
    await page.waitForURL('/dashboard');
  });

  test('访问用户管理页面', async ({ page }) => {
    // 导航到用户管理
    await page.click('text=用户管理');

    // 验证页面标题
    await expect(page.locator('h1:has-text("用户管理")')).toBeVisible();

    // 验证用户列表存在
    await expect(page.locator('text=用户列表')).toBeVisible();
  });

  test('创建新用户', async ({ page }) => {
    await page.goto('/users');

    // 点击添加用户按钮
    await page.click('button:has-text("添加用户")');

    // 填写表单
    await page.fill('input[placeholder="请输入用户名"]', 'testuser');
    await page.fill('input[type="password"]', 'TestPassword123!');
    await page.fill('input[type="email"]', 'test@example.com');

    // 选择角色
    await page.selectOption('select', 'OPERATOR');

    // 提交表单
    await page.click('button:has-text("创建用户")');

    // 验证成功消息
    await expect(page.locator('text=创建成功')).toBeVisible();
  });
});
