import { validateConfig } from './index';

// 应用启动时验证配置
export function initializeConfig() {
  validateConfig();
}
