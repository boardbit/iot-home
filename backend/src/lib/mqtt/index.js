/**
 * MQTT 服务入口
 * Story 3.5: MQTT消息处理服务
 */

import { getMQTTService } from './service';
import { getRuleEngine } from './rule-engine';
import { getAlarmNotifier } from './alarm-notifier';
import logger from '@/lib/utils/logger';

/**
 * 启动 MQTT 服务
 */
export function startMQTTService() {
  try {
    logger.info('正在启动 MQTT 服务...');

    // 获取 MQTT 服务实例并连接
    const mqttService = getMQTTService();
    mqttService.connect();

    logger.info('MQTT 服务启动完成');
  } catch (error) {
    logger.error('MQTT 服务启动失败', { error });
  }
}

/**
 * 停止 MQTT 服务
 */
export function stopMQTTService() {
  try {
    logger.info('正在停止 MQTT 服务...');

    // 获取各服务实例并停止
    const mqttService = getMQTTService();
    const ruleEngine = getRuleEngine();
    const alarmNotifier = getAlarmNotifier();

    // 停止服务
    mqttService.disconnect();
    ruleEngine.stop();
    alarmNotifier.stop();

    logger.info('MQTT 服务已停止');
  } catch (error) {
    logger.error('停止 MQTT 服务时出错', { error });
  }
}

// 导出所有模块
export { getMQTTService, MQTTService } from './service';
export { getRuleEngine, RuleEngine } from './rule-engine';
export { getAlarmNotifier, AlarmNotifier } from './alarm-notifier';

// 默认导出
export default {
  start: startMQTTService,
  stop: stopMQTTService,
};
