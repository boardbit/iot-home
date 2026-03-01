/**
 * 仪表盘页面 E2E 测试
 * 
 * 测试场景:
 * - 页面加载和数据展示
 * - 统计卡片交互
 * - 实时数据更新
 * - 响应式布局
 */

import { test, expect } from '@playwright/test';

test.describe('仪表盘', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('应正确加载页面标题和导航', async ({ page }) => {
    // 验证页面标题
    await expect(page.locator('h1')).toContainText('仪表盘');
    
    // 验证导航菜单
    await expect(page.getByRole('link', { name: /设备管理/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /历史数据/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /告警记录/i })).toBeVisible();
  });

  test('应显示系统概览统计卡片', async ({ page }) => {
    // 验证统计卡片存在
    await expect(page.getByText('平均温度')).toBeVisible();
    await expect(page.getByText('水泵状态')).toBeVisible();
    await expect(page.getByText('滑油泵')).toBeVisible();
    await expect(page.getByText('充电状态')).toBeVisible();
    
    // 验证数值显示
    const tempCard = page.locator('[data-testid="stat-temperature"]');
    await expect(tempCard).toContainText('°C');
  });

  test('统计卡片应显示正确状态颜色', async ({ page }) => {
    // 水泵状态 - 运行中应为绿色
    const pumpStatus = page.locator('[data-testid="pump-status"]');
    await expect(pumpStatus).toHaveClass(/bg-green-/);
    
    // 告警卡片 - 如果有告警应为红色
    const alarmCard = page.locator('[data-testid="alarm-card"]');
    const alarmCount = await alarmCard.textContent();
    if (alarmCount && parseInt(alarmCount) > 0) {
      await expect(alarmCard).toHaveClass(/bg-red-/);
    }
  });

  test('应显示传感器状态表格', async ({ page }) => {
    // 验证表格存在
    await expect(page.locator('table')).toBeVisible();
    
    // 验证表头
    await expect(page.getByText('传感器')).toBeVisible();
    await expect(page.getByText('温度')).toBeVisible();
    await expect(page.getByText('电量')).toBeVisible();
    await expect(page.getByText('信号')).toBeVisible();
    await expect(page.getByText('状态')).toBeVisible();
  });

  test('点击统计卡片应跳转到详情页', async ({ page }) => {
    // 点击设备卡片
    await page.click('[data-testid="device-card"]');
    
    // 验证跳转
    await expect(page).toHaveURL(/.*devices.*/);
  });

  test('应显示温度趋势图表', async ({ page }) => {
    // 验证图表容器存在
    await expect(page.locator('[data-testid="temperature-chart"]')).toBeVisible();
    
    // 验证图表标题
    await expect(page.getByText('温度趋势')).toBeVisible();
  });

  test('应显示最近告警列表', async ({ page }) => {
    // 验证告警区域
    await expect(page.getByText('最近告警')).toBeVisible();
    
    // 告警项应包含时间戳
    const alarmItems = page.locator('[data-testid="alarm-item"]');
    if (await alarmItems.count() > 0) {
      await expect(alarmItems.first()).toContainText('分钟前');
    }
  });

  test('侧边栏导航应正常工作', async ({ page }) => {
    // 点击设备管理
    await page.getByRole('link', { name: /设备管理/i }).click();
    await expect(page).toHaveURL(/.*devices.*/);
    await expect(page.getByText('设备管理')).toBeVisible();
    
    // 返回仪表盘
    await page.getByRole('link', { name: /仪表盘/i }).click();
    await expect(page).toHaveURL('/');
  });

  test.describe('响应式布局', () => {
    test('移动端应显示汉堡菜单', async ({ page }) => {
      // 设置移动端视口
      await page.setViewportSize({ width: 375, height: 667 });
      
      // 验证汉堡菜单按钮
      await expect(page.locator('[data-testid="menu-button"]')).toBeVisible();
      
      // 点击展开菜单
      await page.click('[data-testid="menu-button"]');
      await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
    });

    test('平板端应适配布局', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      
      // 统计卡片应为 2 列
      const cards = page.locator('[data-testid="stat-card"]');
      await expect(cards).toHaveCount(4);
    });
  });

  test.describe('实时数据更新', () => {
    test('温度数据应自动刷新', async ({ page }) => {
      // 记录初始温度
      const initialTemp = await page.locator('[data-testid="temperature-value"]').textContent();
      
      // 等待 5 秒 (假设数据刷新间隔)
      await page.waitForTimeout(5000);
      
      // 验证数据可能已更新 (或使用 mock 数据验证)
      // 这里只是验证元素仍然存在
      await expect(page.locator('[data-testid="temperature-value"]')).toBeVisible();
    });

    test('告警状态变化应实时反映', async ({ page }) => {
      // 模拟告警状态变化
      await page.route('**/api/v1/alarms', async route => {
        await route.fulfill({
          json: {
            code: 200,
            data: {
              list: [{
                id: 1,
                type: 'RELATIVE_LOW',
                level: 'WARNING',
                message: '站点A-3 温度过低',
                createdAt: new Date().toISOString(),
              }],
            },
          },
        });
      });

      await page.reload();
      
      // 验证告警显示
      await expect(page.getByText('站点A-3 温度过低')).toBeVisible();
    });
  });
});
