import { test, expect } from '@playwright/test';

test.describe('数据大屏登录功能', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173/');
    await page.waitForLoadState('networkidle');
    // 等待页面完全加载
    await page.waitForTimeout(3000);
  });

  test('点击管理登录按钮应弹出登录弹窗', async ({ page }) => {
    // 1. 截图记录点击前状态
    await page.screenshot({ path: 'test-results/login-before.png' });
    
    // 2. 查找并点击登录按钮
    const loginButton = page.locator('button:has-text("管理登录")');
    await expect(loginButton).toBeVisible();
    
    // 3. 点击按钮
    await loginButton.click();
    
    // 4. 等待弹窗出现
    await page.waitForTimeout(1000);
    
    // 5. 截图记录点击后状态
    await page.screenshot({ path: 'test-results/login-after.png' });
    
    // 6. 验证弹窗元素
    const dialog = page.locator('[role="dialog"], [data-radix-dialog-content]');
    await expect(dialog).toBeVisible();
    
    // 7. 验证弹窗内容
    await expect(page.locator('text=管理员登录')).toBeVisible();
    await expect(page.locator('input[placeholder="请输入用户名"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button:has-text("登录")')).toBeVisible();
    await expect(page.locator('button:has-text("取消")')).toBeVisible();
  });

  test('登录弹窗应能正常输入和关闭', async ({ page }) => {
    // 打开弹窗
    await page.click('button:has-text("管理登录")');
    await page.waitForTimeout(500);
    
    // 输入用户名密码
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[type="password"]', 'password123');
    
    await page.screenshot({ path: 'test-results/login-filled.png' });
    
    // 点击取消关闭
    await page.click('button:has-text("取消")');
    await page.waitForTimeout(500);
    
    // 验证弹窗已关闭
    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).not.toBeVisible();
    
    await page.screenshot({ path: 'test-results/login-closed.png' });
  });

  test('登录成功后应跳转到Dashboard', async ({ page }) => {
    // 打开弹窗
    await page.click('button:has-text("管理登录")');
    await page.waitForTimeout(500);
    
    // 输入任意内容
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[type="password"]', 'admin');
    
    // 点击登录
    await page.click('button:has-text("登录")');
    
    // 等待跳转
    await page.waitForURL('**/dashboard', { timeout: 5000 });
    
    // 验证跳转成功
    expect(page.url()).toContain('/dashboard');
  });
});
