# Puppeteer Screenshot - 使用示例

## 示例 1: 基本截图

### 场景
快速捕获当前页面状态。

```bash
# 基本用法
node .agents/skills/puppeteer-screenshot/scripts/puppeteer-screenshot.js \
  http://localhost:5173 \
  ./docs/screenshot/dashboard.png

# 输出
✅ Screenshot saved: ./docs/screenshot/dashboard.png
```

---

## 示例 2: UI 回归测试

### 场景
验证代码修改前后的 UI 差异。

```javascript
const { captureScreenshot } = require('../scripts/puppeteer-screenshot.js');
const fs = require('fs');

async function visualRegressionTest() {
  const scenarios = [
    { name: 'dashboard', url: 'http://localhost:5173' },
    { name: 'devices', url: 'http://localhost:5173/devices' },
    { name: 'settings', url: 'http://localhost:5173/settings' }
  ];

  for (const scenario of scenarios) {
    console.log(`Testing ${scenario.name}...`);
    
    await captureScreenshot({
      url: scenario.url,
      outputPath: `./docs/screenshot/regression/${scenario.name}.png`,
      viewport: { width: 1920, height: 1080 },
      delay: 2000  // 等待动画完成
    });
  }

  console.log('All screenshots captured!');
}

visualRegressionTest().catch(console.error);
```

---

## 示例 3: 响应式设计验证

### 场景
验证页面在不同设备上的显示效果。

```javascript
const puppeteer = require('puppeteer');
const { captureScreenshot } = require('../scripts/puppeteer-screenshot.js');

async function testResponsiveDesign() {
  const devices = [
    { name: 'iPhone-SE', width: 375, height: 667 },
    { name: 'iPhone-14', width: 390, height: 844 },
    { name: 'iPad', width: 768, height: 1024 },
    { name: 'MacBook', width: 1440, height: 900 },
    { name: 'Desktop', width: 1920, height: 1080 }
  ];

  for (const device of devices) {
    console.log(`Capturing ${device.name}...`);
    
    await captureScreenshot({
      url: 'http://localhost:5173',
      outputPath: `./docs/screenshot/responsive/${device.name}.png`,
      viewport: { width: device.width, height: device.height },
      fullPage: true
    });
  }
}

testResponsiveDesign().catch(console.error);
```

---

## 示例 4: 暗黑模式截图

### 场景
验证暗黑模式下的 UI 效果。

```javascript
const puppeteer = require('puppeteer');

async function captureDarkMode() {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  await page.setViewport({ width: 1920, height: 1080 });
  
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle2' });

  // 模拟暗黑模式
  await page.emulateMediaFeatures([
    { name: 'prefers-color-scheme', value: 'dark' }
  ]);

  await page.waitForTimeout(1000);

  await page.screenshot({
    path: './docs/screenshot/dark-mode.png',
    fullPage: true
  });

  console.log('✅ Dark mode screenshot saved');
  await browser.close();
}

captureDarkMode().catch(console.error);
```

---

## 示例 5: 元素级截图

### 场景
只截图页面中的特定组件。

```javascript
const puppeteer = require('puppeteer');

async function captureElement() {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto('http://localhost:5173', { waitUntil: 'networkidle2' });

  // 等待元素出现
  await page.waitForSelector('.stat-card');

  // 截图第一个统计卡片
  const element = await page.$('.stat-card');
  await element.screenshot({
    path: './docs/screenshot/stat-card.png'
  });

  // 截图所有统计卡片
  const cards = await page.$$('.stat-card');
  for (let i = 0; i < cards.length; i++) {
    await cards[i].screenshot({
      path: `./docs/screenshot/stat-card-${i + 1}.png`
    });
  }

  console.log(`✅ Captured ${cards.length} cards`);
  await browser.close();
}

captureElement().catch(console.error);
```

---

## 示例 6: 截图对比分析

### 场景
对比两个截图，找出差异。

```javascript
const fs = require('fs');
const { captureScreenshot } = require('../scripts/puppeteer-screenshot.js');

async function compareScreenshots() {
  // 捕获当前状态
  await captureScreenshot({
    url: 'http://localhost:5173',
    outputPath: './docs/screenshot/current.png'
  });

  // 读取参考截图（如果不存在则创建）
  const referencePath = './docs/screenshot/reference.png';
  if (!fs.existsSync(referencePath)) {
    fs.copyFileSync('./docs/screenshot/current.png', referencePath);
    console.log('Reference screenshot created');
    return;
  }

  // 使用 pixelmatch 进行图像对比（需要安装：npm install pixelmatch pngjs）
  const pixelmatch = require('pixelmatch');
  const { PNG } = require('pngjs');

  const img1 = PNG.sync.read(fs.readFileSync(referencePath));
  const img2 = PNG.sync.read(fs.readFileSync('./docs/screenshot/current.png'));

  const { width, height } = img1;
  const diff = new PNG({ width, height });

  const diffPixels = pixelmatch(
    img1.data,
    img2.data,
    diff.data,
    width,
    height,
    { threshold: 0.1 }
  );

  fs.writeFileSync('./docs/screenshot/diff.png', PNG.sync.write(diff));

  console.log(`Difference: ${diffPixels} pixels`);
  
  if (diffPixels > 100) {
    console.log('⚠️  Visual regression detected!');
  } else {
    console.log('✅ No significant changes');
  }
}

compareScreenshots().catch(console.error);
```

---

## 示例 7: 自动化 UI 测试报告

### 场景
生成包含截图的 UI 测试报告。

```javascript
const { captureScreenshot } = require('../scripts/puppeteer-screenshot.js');
const fs = require('fs');

async function generateUIReport() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportDir = `./docs/screenshot/reports/${timestamp}`;
  fs.mkdirSync(reportDir, { recursive: true });

  const testCases = [
    { name: 'Dashboard', url: 'http://localhost:5173' },
    { name: 'Devices', url: 'http://localhost:5173/devices' },
    { name: 'History', url: 'http://localhost:5173/history' },
    { name: 'Alarms', url: 'http://localhost:5173/alarms' },
    { name: 'Settings', url: 'http://localhost:5173/settings' }
  ];

  const results = [];

  for (const testCase of testCases) {
    try {
      const screenshotPath = `${reportDir}/${testCase.name.toLowerCase()}.png`;
      
      await captureScreenshot({
        url: testCase.url,
        outputPath: screenshotPath,
        viewport: { width: 1920, height: 1080 }
      });

      results.push({
        name: testCase.name,
        status: 'passed',
        screenshot: screenshotPath
      });
    } catch (error) {
      results.push({
        name: testCase.name,
        status: 'failed',
        error: error.message
      });
    }
  }

  // 生成 HTML 报告
  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>UI Test Report - ${timestamp}</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 20px; }
    .test-case { margin: 20px 0; padding: 20px; border: 1px solid #ddd; border-radius: 8px; }
    .passed { border-left: 4px solid #22c55e; }
    .failed { border-left: 4px solid #ef4444; }
    img { max-width: 100%; border: 1px solid #eee; }
  </style>
</head>
<body>
  <h1>UI Test Report</h1>
  <p>Generated: ${new Date().toLocaleString()}</p>
  ${results.map(r => `
    <div class="test-case ${r.status}">
      <h3>${r.name} - ${r.status.toUpperCase()}</h3>
      ${r.screenshot ? `<img src="${r.screenshot}" alt="${r.name}">` : `<p>Error: ${r.error}</p>`}
    </div>
  `).join('')}
</body>
</html>`;

  fs.writeFileSync(`${reportDir}/report.html`, html);
  console.log(`Report generated: ${reportDir}/report.html`);
}

generateUIReport().catch(console.error);
```

---

## 示例 8: 性能监控截图

### 场景
在特定性能指标下捕获截图。

```javascript
const puppeteer = require('puppeteer');

async function captureWithMetrics() {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  // 启用性能监控
  await page.evaluateOnNewDocument(() => {
    window.perfMetrics = {};
  });

  await page.goto('http://localhost:5173', { waitUntil: 'networkidle2' });

  // 收集性能指标
  const metrics = await page.evaluate(() => {
    return {
      loadTime: performance.timing.loadEventEnd - performance.timing.navigationStart,
      domContentLoaded: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart,
      firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime,
      firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime
    };
  });

  console.log('Performance Metrics:', metrics);

  // 截图
  await page.screenshot({
    path: `./docs/screenshot/perf-${Date.now()}.png`,
    fullPage: true
  });

  await browser.close();
}

captureWithMetrics().catch(console.error);
```

---

## 集成到 CI/CD

### GitHub Actions 示例

```yaml
name: UI Regression Test

on: [push, pull_request]

jobs:
  screenshot:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm install
      
      - name: Start dev server
        run: npm run dev &
      
      - name: Wait for server
        run: npx wait-on http://localhost:5173
      
      - name: Run screenshot tests
        run: node .agents/skills/puppeteer-screenshot/examples/regression-test.js
      
      - name: Upload screenshots
        uses: actions/upload-artifact@v2
        with:
          name: screenshots
          path: ./docs/screenshot/
```

---

## 最佳实践

1. **等待内容加载**: 总是使用 `waitUntil: 'networkidle2'` 或适当的延迟
2. **固定视口**: 测试时使用固定的视口大小确保一致性
3. **清理环境**: 每次测试前清理截图目录避免混淆
4. **版本控制**: 将参考截图提交到版本控制，便于追踪变更
5. **命名规范**: 使用清晰的命名约定，包含页面名称和视口信息

---

## 参考

- [Puppeteer API Documentation](https://pptr.dev/api/puppeteer.page.screenshot)
- [Puppeteer Best Practices](https://pptr.dev/guides/evaluation)
