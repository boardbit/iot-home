import type { Plugin } from 'vite';
interface AutoScreenshotOptions {
    /** 截图保存目录，默认为 <项目根目录>/docs/screenshot/ */
    outputDir?: string;
    /** 截图延迟（毫秒），等待页面完全渲染 */
    delay?: number;
    /** 视口尺寸 */
    viewport?: {
        width: number;
        height: number;
    };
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
export declare function autoScreenshotPlugin(options?: AutoScreenshotOptions): Plugin;
export default autoScreenshotPlugin;
