# E2E 测试指南

## 快速开始

### 安装依赖

```bash
# 安装 Playwright
npm install --save-dev @playwright/test
npx playwright install

# 或者使用 pnpm
pnpm add --save-dev @playwright/test
pnpm exec playwright install
```

### 运行测试

```bash
# 运行所有测试
npx playwright test

# 运行特定测试文件
npx playwright test dashboard.spec.ts

# 运行 Bug 回归测试
npx playwright test bugs/

# 调试模式
npx playwright test --debug

#  headed 模式（可见浏览器）
npx playwright test --headed

# 生成报告
npx playwright test --reporter=html
npx playwright show-report
```

### 测试结构

```
e2e/
├── tests/
│   ├── dashboard.spec.ts      # 仪表盘功能测试
│   ├── devices.spec.ts        # 设备管理测试
│   └── bugs/                  # Bug 回归测试
├── utils/
│   └── test-helpers.ts        # 测试辅助函数
└── README.md                  # 本文件
```

## 编写测试的最佳实践

### 1. 使用 data-testid 定位元素

```html
<!-- 推荐 -->
<button data-testid="save-thresholds">保存配置</button>

<!-- 不推荐 -->
<button class="btn-primary">保存配置</button>
```

### 2. 每个测试独立

```typescript
test.beforeEach(async ({ page }) => {
  // 每个测试前重置状态
  await page.goto('/devices');
});
```

### 3. 清晰的测试命名

```typescript
// 好
test('保存阈值后应显示成功提示', async ({ page }) => { ... });

// 不好
test('test save', async ({ page }) => { ... });
```

## 调试技巧

### 使用 Trace Viewer

```bash
npx playwright test --trace=on
npx playwright show-trace test-results/trace.zip
```

### 慢动作回放

```typescript
test.use({
  launchOptions: {
    slowMo: 100, // 每个操作延迟 100ms
  },
});
```

### 截图对比

```typescript
// 截图保存
await page.screenshot({ path: 'screenshot.png' });

// 对比截图
expect(await page.screenshot()).toMatchSnapshot('dashboard.png');
```
