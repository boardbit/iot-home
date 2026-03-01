---
name: puppeteer-screenshot
description: Capture and analyze webpage screenshots using Puppeteer. Use when verifying UI appearance, comparing before/after changes, analyzing visual layout, checking responsive design, or validating that frontend changes match expected designs.
---

# Puppeteer Screenshot Skill

Capture and analyze webpage screenshots using Puppeteer for UI validation and debugging.

## When to Use

- Validating UI changes
- Comparing actual vs expected designs
- Checking responsive layouts
- Documenting UI states
- Visual regression testing
- Analyzing styling issues

## Quick Start

### Basic Screenshot

```bash
# Use the provided script
node ./scripts/puppeteer-screenshot.js http://localhost:5173 ./docs/screenshot/current.png
```

### Capture with Custom Viewport

```javascript
const { captureScreenshot } = require('./scripts/puppeteer-screenshot.js');

await captureScreenshot({
  url: 'http://localhost:5173',
  outputPath: './docs/screenshot/desktop.png',
  viewport: { width: 1920, height: 1080 }
});
```

## Screenshot Methods

### Method 1: Full Page Screenshot

```javascript
const puppeteer = require('puppeteer');

const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();
await page.goto(url, { waitUntil: 'networkidle2' });

// Full page screenshot
await page.screenshot({
  path: './screenshot.png',
  fullPage: true
});

await browser.close();
```

### Method 2: Element Screenshot

```javascript
// Screenshot specific element
const element = await page.$('.card');
await element.screenshot({ path: './card.png' });
```

### Method 3: Clipped Screenshot (Full Width)

Reference implementation from `./scripts/puppeteer.js`:

```javascript
const contentBox = await page.$eval('body', (element) => {
  const rect = element.getBoundingClientRect();
  return {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height + 30, // Extra padding
  };
});

const image = await page.screenshot({
  encoding: 'base64',
  clip: {
    x: contentBox.x,
    y: contentBox.y,
    width: contentBox.width,
    height: contentBox.height,
  },
});
```

## Analysis Workflow

### 1. Capture Reference Screenshot

```bash
# Save expected design
node ./scripts/puppeteer-screenshot.js http://design-reference.com ./docs/screenshot/expected.png
```

### 2. Capture Current Implementation

```bash
# Save current implementation
node ./scripts/puppeteer-screenshot.js http://localhost:5173 ./docs/screenshot/current.png
```

### 3. Visual Comparison

Load both images and compare:
- Layout differences
- Color variations
- Spacing issues
- Missing elements

### 4. Iterative Fix

```
1. Capture screenshot
2. Analyze differences
3. Apply fixes
4. Re-capture
5. Verify changes
```

## Integration with Bug Fix

When fixing a UI bug:

1. **Before Fix**
   ```bash
   node ./scripts/puppeteer-screenshot.js http://localhost:5173 ./docs/screenshot/before.png
   ```

2. **Apply Fix**
   - Modify CSS/components
   - Restart dev server if needed

3. **After Fix**
   ```bash
   node ./scripts/puppeteer-screenshot.js http://localhost:5173 ./docs/screenshot/after.png
   ```

4. **Compare**
   - View both images side-by-side
   - Verify bug is resolved
   - Check no regressions introduced

## Advanced Usage

### Mobile Viewport

```javascript
await captureScreenshot({
  url: 'http://localhost:5173',
  outputPath: './mobile.png',
  viewport: { width: 375, height: 812 },
  userAgent: 'iPhone'
});
```

### Wait for Elements

```javascript
await page.goto(url, { waitUntil: 'networkidle2' });

// Wait for specific element
await page.waitForSelector('.loaded-content', { timeout: 5000 });

// Additional delay for animations
await page.waitForTimeout(1000);

await page.screenshot({ path: './result.png' });
```

### Dark Mode Screenshot

```javascript
await page.emulateMediaFeatures([
  { name: 'prefers-color-scheme', value: 'dark' }
]);
await page.screenshot({ path: './dark-mode.png' });
```

## Common Issues

| Issue | Solution |
|-------|----------|
| Screenshot too small | Check viewport size, ensure `networkidle2` wait |
| Missing styles | Wait for CSS to load, add delay |
| Fonts not loaded | Use `waitForTimeout` or `waitForNetworkIdle` |
| Animations incomplete | Add `waitForTimeout` before screenshot |
| Elements not visible | Check `headless: false` for debugging |


---

## 详细示例

更多使用示例见: `examples/usage-examples.md`

- 示例 1: 基本截图
- 示例 2: UI 回归测试
- 示例 3: 响应式设计验证
- 示例 4: 暗黑模式截图
- 示例 5: 元素级截图
- 示例 6: 截图对比分析
- 示例 7: 自动化 UI 测试报告
- 示例 8: 性能监控截图
- CI/CD 集成示例

## 参考资料

- [Puppeteer Documentation](https://pptr.dev/)
