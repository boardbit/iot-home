const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// 项目根目录（脚本位于 .agents/skills/puppeteer-screenshot/scripts/）
// 使用绝对路径确保正确
const PROJECT_ROOT = '/Users/sunjunzhao/innev/projects/iot-home';
const DEFAULT_SCREENSHOT_DIR = path.join(PROJECT_ROOT, 'docs', 'screenshot');

/**
 * Capture screenshot of a webpage
 * @param {Object} options
 * @param {string} options.url - URL to capture
 * @param {string} options.outputPath - Output file path (默认: <项目目录>/docs/screenshot/screenshot-<timestamp>.png)
 * @param {Object} options.viewport - Viewport dimensions { width, height }
 * @param {boolean} options.fullPage - Capture full page
 * @returns {Promise<string>} - Path to saved screenshot
 */
async function captureScreenshot(options = {}) {
  // 生成默认文件名
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const defaultOutputPath = path.join(DEFAULT_SCREENSHOT_DIR, `screenshot-${timestamp}.png`);

  const {
    url = 'http://localhost:5173',
    outputPath = defaultOutputPath,
    viewport = { width: 1920, height: 1080 },
    fullPage = false,
    waitForSelector,
    delay = 1000,
  } = options;

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  
  try {
    // Capture console logs
    page.on('console', msg => console.log('Browser console:', msg.text()));
    page.on('pageerror', error => console.log('Browser error:', error.message));
    
    // Set viewport
    await page.setViewport(viewport);

    // Navigate to page
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    
    // Wait for charts to render
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Wait for specific element if provided
    if (waitForSelector) {
      await page.waitForSelector(waitForSelector, { timeout: 10000 });
    }

    // Wait for charts to be rendered
    await page.waitForFunction(() => {
      const charts = document.querySelectorAll('[class*="echarts"]');
      return charts.length > 0;
    }, { timeout: 10000 }).catch(() => {
      console.log('Warning: No ECharts elements found');
    });

    // Additional delay for animations/fonts
    await new Promise(resolve => setTimeout(resolve, delay));

    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Capture screenshot
    if (fullPage) {
      await page.screenshot({
        path: outputPath,
        fullPage: true,
      });
    } else {
      // Capture visible area with body dimensions
      const contentBox = await page.$eval('body', (element) => {
        const rect = element.getBoundingClientRect();
        return {
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height + 30, // Extra padding
        };
      });

      await page.screenshot({
        path: outputPath,
        clip: {
          x: contentBox.x,
          y: contentBox.y,
          width: contentBox.width,
          height: contentBox.height,
        },
      });
    }

    console.log(`✅ Screenshot saved: ${outputPath}`);
    await browser.close();
    return outputPath;

  } catch (error) {
    console.error('❌ Screenshot failed:', error.message);
    await browser.close();
    throw error;
  }
}

/**
 * Capture base64 screenshot for inline use
 * @param {string} url - URL to capture
 * @returns {Promise<string>} - Base64 encoded image
 */
async function captureScreenshotBase64(url = 'http://localhost:5173') {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  try {
    await page.goto(url, { waitUntil: 'networkidle2' });
    await new Promise(resolve => setTimeout(resolve, 1000));

    const contentBox = await page.$eval('body', (element) => {
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height + 30,
      };
    });

    const base64 = await page.screenshot({
      encoding: 'base64',
      clip: contentBox,
    });

    await browser.close();
    return base64;

  } catch (error) {
    await browser.close();
    throw error;
  }
}

// CLI usage
if (require.main === module) {
  const [url, customOutputPath] = process.argv.slice(2);

  if (!url) {
    console.log('Usage: node puppeteer-screenshot.js <url> [outputPath]');
    console.log('Example: node puppeteer-screenshot.js http://localhost:5173');
    console.log(`Default output: ${DEFAULT_SCREENSHOT_DIR}/screenshot-<timestamp>.png`);
    process.exit(1);
  }

  captureScreenshot({
    url,
    outputPath: customOutputPath,
  }).catch(console.error);
}

module.exports = {
  captureScreenshot,
  captureScreenshotBase64,
};
