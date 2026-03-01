/**
 * 设备管理页面 E2E 测试
 * 
 * 测试场景:
 * - 设备列表展示和筛选
 * - 设备注册流程
 * - 设备详情查看
 * - 阈值配置修改
 */

import { test, expect } from '@playwright/test';

test.describe('设备管理', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/devices');
  });

  test.describe('设备列表', () => {
    test('应显示设备列表页面', async ({ page }) => {
      await expect(page.getByText('设备管理')).toBeVisible();
      await expect(page.getByRole('button', { name: /注册设备/i })).toBeVisible();
    });

    test('应显示设备统计信息', async ({ page }) => {
      await expect(page.getByText('设备总数')).toBeVisible();
      await expect(page.getByText('在线设备')).toBeVisible();
      await expect(page.getByText('离线设备')).toBeVisible();
    });

    test('应支持搜索设备', async ({ page }) => {
      // 在搜索框输入关键字
      await page.fill('[data-testid="search-input"]', 'TEST');
      
      // 等待搜索结果
      await page.waitForTimeout(500);
      
      // 验证搜索结果
      const devices = page.locator('[data-testid="device-card"]');
      // 所有显示的卡片应包含搜索关键字
      for (const device of await devices.all()) {
        const text = await device.textContent();
        expect(text?.toLowerCase()).toContain('test');
      }
    });

    test('应支持状态筛选', async ({ page }) => {
      // 选择在线状态
      await page.selectOption('[data-testid="status-filter"]', 'ONLINE');
      
      await page.waitForTimeout(500);
      
      // 验证所有显示的设备都是在线状态
      const statusBadges = page.locator('[data-testid="device-status"]');
      for (const badge of await statusBadges.all()) {
        await expect(badge).toContainText('在线');
      }
    });

    test('点击设备卡片应进入详情页', async ({ page }) => {
      // 点击第一个设备卡片
      await page.click('[data-testid="device-card"]:first-child');
      
      // 验证跳转到详情页
      await expect(page).toHaveURL(/.*devices\/.+/);
      
      // 验证详情页元素
      await expect(page.getByText('基本信息')).toBeVisible();
      await expect(page.getByText('传感器配置')).toBeVisible();
      await expect(page.getByText('阈值设置')).toBeVisible();
    });
  });

  test.describe('设备注册', () => {
    test('应能成功注册新设备', async ({ page }) => {
      // 点击注册按钮
      await page.click('[data-testid="register-device-btn"]');
      
      // 填写表单
      await page.fill('[name="deviceId"]', 'NEW001');
      await page.fill('[name="name"]', '新测试设备');
      await page.fill('[name="location"]', '测试实验室');
      
      // 提交表单
      await page.click('[data-testid="submit-register"]');
      
      // 验证成功提示
      await expect(page.getByText('设备注册成功')).toBeVisible();
      
      // 验证新设备出现在列表中
      await expect(page.getByText('新测试设备')).toBeVisible();
    });

    test('重复 deviceId 应显示错误', async ({ page }) => {
      await page.click('[data-testid="register-device-btn"]');
      
      // 填写已存在的 deviceId
      await page.fill('[name="deviceId"]', 'EXIST001');
      await page.fill('[name="name"]', '重复设备');
      
      await page.click('[data-testid="submit-register"]');
      
      // 验证错误提示
      await expect(page.getByText('设备ID已存在')).toBeVisible();
    });

    test('缺少必填字段应显示验证错误', async ({ page }) => {
      await page.click('[data-testid="register-device-btn"]');
      
      // 直接提交空表单
      await page.click('[data-testid="submit-register"]');
      
      // 验证验证错误
      await expect(page.getByText('请输入设备ID')).toBeVisible();
      await expect(page.getByText('请输入设备名称')).toBeVisible();
    });

    test('应能取消注册', async ({ page }) => {
      await page.click('[data-testid="register-device-btn"]');
      
      // 填写部分信息
      await page.fill('[name="deviceId"]', 'CANCEL001');
      
      // 点击取消
      await page.click('[data-testid="cancel-register"]');
      
      // 验证返回列表页
      await expect(page).toHaveURL(/.*devices.*/);
      
      // 验证设备未创建
      await expect(page.getByText('CANCEL001')).not.toBeVisible();
    });
  });

  test.describe('设备详情', () => {
    test.beforeEach(async ({ page }) => {
      // 先进入设备详情页
      await page.click('[data-testid="device-card"]:first-child');
    });

    test('应显示设备基本信息', async ({ page }) => {
      await expect(page.locator('[data-testid="device-id"]')).toBeVisible();
      await expect(page.locator('[data-testid="device-name"]')).toBeVisible();
      await expect(page.locator('[data-testid="device-status"]')).toBeVisible();
    });

    test('应能编辑设备信息', async ({ page }) => {
      // 修改设备名称
      await page.fill('[name="name"]', '修改后的名称');
      await page.fill('[name="location"]', '新位置');
      
      // 保存
      await page.click('[data-testid="save-device-info"]');
      
      // 验证成功提示
      await expect(page.getByText('保存成功')).toBeVisible();
      
      // 验证修改已保存
      await expect(page.getByText('修改后的名称')).toBeVisible();
    });

    test('应能删除设备', async ({ page }) => {
      // 点击删除
      await page.click('[data-testid="delete-device"]');
      
      // 确认删除对话框
      await expect(page.getByText('确定要删除此设备吗')).toBeVisible();
      
      // 确认删除
      await page.click('[data-testid="confirm-delete"]');
      
      // 验证返回列表页
      await expect(page).toHaveURL(/.*devices.*/);
    });
  });

  test.describe('传感器配置', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('[data-testid="device-card"]:first-child');
      await page.click('[data-testid="sensors-tab"]');
    });

    test('应显示传感器配置表格', async ({ page }) => {
      await expect(page.locator('table')).toBeVisible();
      
      // 验证 16 路传感器
      const rows = page.locator('[data-testid="sensor-row"]');
      await expect(rows).toHaveCount(16);
    });

    test('应能启用/禁用传感器', async ({ page }) => {
      // 找到第一个传感器行
      const firstRow = page.locator('[data-testid="sensor-row"]').first();
      
      // 点击开关
      await firstRow.locator('[data-testid="sensor-toggle"]').click();
      
      // 验证状态变化
      await expect(page.getByText('配置已更新')).toBeVisible();
    });

    test('应能编辑传感器名称和位置', async ({ page }) => {
      // 点击编辑
      await page.click('[data-testid="edit-sensor"]:first-child');
      
      // 修改信息
      await page.fill('[name="sensorName"]', '修改后的传感器名称');
      await page.fill('[name="sensorLocation"]', '新安装位置');
      
      // 保存
      await page.click('[data-testid="save-sensor"]');
      
      // 验证修改
      await expect(page.getByText('修改后的传感器名称')).toBeVisible();
    });
  });

  test.describe('阈值配置', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('[data-testid="device-card"]:first-child');
      await page.click('[data-testid="thresholds-tab"]');
    });

    test('应显示阈值配置表单', async ({ page }) => {
      await expect(page.getByText('CH3 低温报警')).toBeVisible();
      await expect(page.getByText('CH4 水泵控制')).toBeVisible();
      await expect(page.getByText('CH5 滑油泵控制')).toBeVisible();
      await expect(page.getByText('CH6 充电控制')).toBeVisible();
    });

    test('应能修改 CH3 报警阈值', async ({ page }) => {
      // 修改阈值
      await page.fill('[name="ch3Threshold"]', '26');
      
      // 保存
      await page.click('[data-testid="save-thresholds"]');
      
      // 验证成功
      await expect(page.getByText('配置已更新')).toBeVisible();
    });

    test('CH4 启动阈值应小于停止阈值', async ({ page }) => {
      // 设置非法值
      await page.fill('[name="ch4StartThreshold"]', '65');
      await page.fill('[name="ch4StopThreshold"]', '60');
      
      // 保存
      await page.click('[data-testid="save-thresholds"]');
      
      // 验证错误提示
      await expect(page.getByText('启动温度必须低于停止温度')).toBeVisible();
    });

    test('应能启用/禁用 CH5 触发点', async ({ page }) => {
      // 勾选 35°C 触发
      await page.click('[data-testid="ch5-trigger-35"]');
      
      // 保存
      await page.click('[data-testid="save-thresholds"]');
      
      // 验证成功
      await expect(page.getByText('配置已更新')).toBeVisible();
    });

    test('应能恢复默认配置', async ({ page }) => {
      // 修改一些值
      await page.fill('[name="ch3Threshold"]', '30');
      
      // 点击恢复默认
      await page.click('[data-testid="reset-defaults"]');
      
      // 确认恢复
      await page.click('[data-testid="confirm-reset"]');
      
      // 验证恢复为默认值 (25)
      await expect(page.locator('[name="ch3Threshold"]')).toHaveValue('25');
    });

    test('配置修改后应下发到设备', async ({ page }) => {
      // 修改阈值
      await page.fill('[name="ch3Threshold"]', '27');
      
      // 保存
      await page.click('[data-testid="save-thresholds"]');
      
      // 验证下发状态
      await expect(page.getByText('配置已下发到设备')).toBeVisible();
    });
  });
});
