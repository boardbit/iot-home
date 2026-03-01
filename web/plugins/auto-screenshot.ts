import type { Plugin } from 'vite';
import { captureScreenshot } from '../../.agents/skills/puppeteer-screenshot/scripts/puppeteer-screenshot.js';
import path from 'path';
import fs from 'fs';

interface AutoScreenshotOptions {
  /** 截图保存目录，默认为 <项目根目录>/docs/screenshot/ */
  outputDir?: string;
  /** 截图延迟（毫秒），等待页面完全渲染 */
  delay?: number;
  /** 视口尺寸 */
  viewport?: { width: number; height: number };
  /** 是否在热更新时重新截图 */
  screenshotOnHMR?: boolean;
  /** 截图间隔（毫秒），避免频繁截图 */
  minInterval?: number;
}

/**
 * Vite 插件：开发时自动截图验证
 *
 * 使用方式：
 * 1. 启动 dev server 后自动截图首页
 * 2. 热更新后自动截图（可配置）
 * 3. 按 Ctrl+S 在浏览器中手动触发截图
 */
export function autoScreenshotPlugin(options: AutoScreenshotOptions = {}): Plugin {
  const {
    outputDir = path.resolve(__dirname, '../../docs/screenshot'),
    delay = 3000,
    viewport = { width: 1920, height: 1080 },
    screenshotOnHMR = true,
    minInterval = 5000,
  } = options;

  let lastScreenshotTime = 0;
  let serverUrl = '';
  let isFirstStart = true;

  // 确保输出目录存在
  const ensureDir = (dir: string) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  };

  // 执行截图
  const takeScreenshot = async (url: string, suffix = '') => {
    const now = Date.now();
    if (now - lastScreenshotTime < minInterval) {
      return;
    }
    lastScreenshotTime = now;

    ensureDir(outputDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `screenshot${suffix ? `-${suffix}` : ''}-${timestamp}.png`;
    const outputPath = path.join(outputDir, filename);

    try {
      console.log(`\n📸 [Auto Screenshot] Taking screenshot of ${url}...`);
      await captureScreenshot({
        url,
        outputPath,
        viewport,
        delay,
      });
      console.log(`✅ [Auto Screenshot] Saved: ${outputPath}\n`);
    } catch (error) {
      console.error(`❌ [Auto Screenshot] Failed:`, error);
    }
  };

  return {
    name: 'vite-plugin-auto-screenshot',
    apply: 'serve',

    configureServer(server) {
      // 服务器启动后截图
      server.httpServer?.once('listening', () => {
        const address = server.httpServer?.address();
        if (address && typeof address === 'object') {
          const port = address.port;
          serverUrl = `http://localhost:${port}`;

          // 延迟等待服务器完全启动
          setTimeout(() => {
            takeScreenshot(serverUrl, 'startup');
          }, delay + 1000);
        }
      });

      // 添加 API 端点供手动触发截图
      server.middlewares.use('/__screenshot', async (req, res, next) => {
        if (req.url === '/trigger' && req.method === 'POST') {
          if (serverUrl) {
            await takeScreenshot(serverUrl, 'manual');
            res.statusCode = 200;
            res.end(JSON.stringify({ success: true }));
          } else {
            res.statusCode = 503;
            res.end(JSON.stringify({ error: 'Server not ready' }));
          }
          return;
        }
        next();
      });
    },

    handleHotUpdate({ file }) {
      // 热更新时截图（排除非源码文件）
      if (
        screenshotOnHMR &&
        serverUrl &&
        (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.css')) &&
        !file.includes('node_modules')
      ) {
        // 使用防抖避免频繁截图
        setTimeout(() => {
          takeScreenshot(serverUrl, 'hmr');
        }, delay);
      }
    },
  };
}

export default autoScreenshotPlugin;
