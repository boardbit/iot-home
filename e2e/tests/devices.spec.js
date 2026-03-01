/**
 * 设备管理 E2E 测试
 * Story 5.2: 功能测试
 */

import { test, expect } from '@playwright/test';

test.describe('设备管理', () => {
  test.beforeEach(async ({ page }) => {
    // 登录
    await page.goto('/login');
    await page.click('button:has-text("演示模式登录")');
    await page.waitForURL('/dashboard');
  });

  test('查看设备列表', async ({ page }) => {
    await page.goto('/devices');

    // 验证页面标题
    await expect(page.locator('h1:has-text("设备管理")')).toBeVisible();

    // 验证设备列表存在
    await expect(page.locator('text=设备列表')).toBeVisible();
  });

  test('注册新设备', async ({ page }) => {
    await page.goto('/devices/register');

    // 填写表单
    await page.fill('input[placeholder="请输入设备ID"]', 'TEST001');
    await page.fill('input[placeholder="请输入设备名称"]', '测试设备');
    await page.fill('input[placeholder="请输入安装位置"]', '测试实验室');

    // 提交表单
    await page.click('button:has-text("注册设备")');

    // 验证成功或显示设备已存在
    await expect(
      page.locator('text=注册成功').or(page.locator('text=已存在'))
    ).toBeVisible();
  });

  test('查看设备详情', async ({ page }) => {
    await page.goto('/devices');

    // 点击第一个设备的查看按钮
    const viewButton = page.locator('button[title="查看详情"]').first();
    if (await viewButton.isVisible()) {
      await viewButton.click();

      // 验证详情页元素
      await expect(page.locator('text=设备信息')).toBeVisible();
    }
  });
});

test.describe('监控仪表盘', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.click('button:has-text("演示模式登录")');
    await page.waitForURL('/dashboard');
  });

  test('仪表盘显示温度数据', async ({ page }) => {
    // 验证仪表盘标题
    await expect(page.locator('h1:has-text("实时监控")')).toBeVisible();

    // 验证传感器组卡片存在
    await expect(page.locator('text=传感器组')).toBeVisible();
  });

  test('导航到历史数据页面', async ({ page }) => {
    await page.click('text=历史数据');

    await page.waitForURL('/history');

    await expect(page.locator('h1:has-text("历史数据")')).toBeVisible();
  });

  test('导航到告警管理页面', async ({ page }) => {
    await page.click('text=告警管理');

    await page.waitForURL('/alarms');

    await expect(page.locator('h1:has-text("告警管理")')).toBeVisible();
  });
});
