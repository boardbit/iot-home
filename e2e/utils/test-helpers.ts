/**
 * E2E 测试辅助函数
 */

import { Page, expect } from '@playwright/test';

/**
 * 等待并点击元素
 */
export async function waitAndClick(page: Page, selector: string) {
  await page.waitForSelector(selector);
  await page.click(selector);
}

/**
 * 填写表单并提交
 */
export async function fillForm(page: Page, data: Record<string, string>) {
  for (const [name, value] of Object.entries(data)) {
    await page.fill(`[name="${name}"]`, value);
  }
}

/**
 * 验证 Toast 提示
 */
export async function expectToast(page: Page, message: string, type: 'success' | 'error' = 'success') {
  const toast = page.locator(`[data-testid="toast-${type}"]`);
  await expect(toast).toContainText(message);
  await expect(toast).toBeVisible();
}

/**
 * 模拟 API 响应
 */
export async function mockApiResponse(page: Page, url: string, data: unknown, status = 200) {
  await page.route(url, async route => {
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(data),
    });
  });
}

/**
 * 登录（如果需要）
 */
export async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.fill('[name="username"]', username);
  await page.fill('[name="password"]', password);
  await page.click('[data-testid="login-button"]');
  await expect(page).toHaveURL('/');
}

/**
 * 等待加载完成
 */
export async function waitForLoading(page: Page) {
  await page.waitForSelector('[data-testid="loading"]', { state: 'detached' });
}

/**
 * 截图并保存（用于调试）
 */
export async function screenshot(page: Page, name: string) {
  await page.screenshot({ path: `e2e/screenshots/${name}.png`, fullPage: true });
}
