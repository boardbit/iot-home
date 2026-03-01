/**
 * 告警规则引擎
 * Story 3.5: MQTT消息处理服务
 * 
 * 功能:
 * - 相对低温检测
 * - 绝对低温检测
 * - 设备离线检测
 * - 告警状态机管理
 */

import logger from '@/lib/utils/logger';
import { prisma } from '@/lib/db/prisma';
import { getAlarmNotifier } from './alarm-notifier';

// 告警级别
// 告警类型

/**
 * 告警规则引擎类
 */
export class RuleEngine {
  constructor() {
    this.thresholds = new Map();
    this.lastSeenMap = new Map(); // 设备最后活跃时间
    this.alarmStateMap = new Map(); // 告警状态机
    this.envTemp = 20; // 环境温度 (°C)，可从配置获取
    this.offlineCheckInterval = null;

    this.loadThresholds();
    this.startOfflineCheck();
  }

  /**
   * 从数据库加载阈值配置
   */
  async loadThresholds() {
    try {
      const configs = await prisma.thresholdConfig.findMany();
      
      for (const config of configs) {
        this.thresholds.set(config.deviceId, {
          relative: config.hysteresis || 5,
          absolute: config.ch3Threshold || 5,
          target: config.ch4StartThreshold || 15,
        });
      }

      logger.info('阈值配置已加载', { count: configs.length });
    } catch (error) {
      logger.error('加载阈值配置失败', { error });
    }
  }

  /**
   * 评估告警规则
   */
  async evaluate(deviceId, data) {
    try {
      // 更新设备最后活跃时间
      this.lastSeenMap.set(deviceId, Date.now());

      // 获取阈值配置
      const threshold = this.thresholds.get(deviceId) || {
        relative: 5,
        absolute: 5,
        target: 15,
      };

      // 获取最低温度
      if (!data.sensors || data.sensors.length === 0) return;
      
      const minTemp = Math.min(...data.sensors.map((s) => s.temp));
      const minTempSensor = data.sensors.find((s) => s.temp === minTemp);

      // 检查绝对低温 (critical)
      if (minTemp < threshold.absolute) {
        await this.triggerAlarm(deviceId, 'absolute_low', 'critical', {
          temp: minTemp,
          threshold: threshold.absolute,
          message: `绝对低温告警: 当前温度${minTemp.toFixed(1)}°C低于阈值${threshold.absolute}°C`,
          sensorGroup: minTempSensor?.group,
          sensorNode: minTempSensor?.node,
        });
      }

      // 检查相对低温 (warning)
      const relativeThreshold = this.envTemp - threshold.relative;
      if (minTemp < relativeThreshold) {
        await this.triggerAlarm(deviceId, 'relative_low', 'warning', {
          temp: minTemp,
          threshold: relativeThreshold,
          message: `相对低温告警: 当前温度${minTemp.toFixed(1)}°C低于相对阈值${relativeThreshold}°C`,
          sensorGroup: minTempSensor?.group,
          sensorNode: minTempSensor?.node,
        });
      }
    } catch (error) {
      logger.error('告警规则评估失败', { error, deviceId });
    }
  }

  /**
   * 触发告警
   */
  async triggerAlarm(
    deviceId,
    type,
    level,
    details
  ) {
    const alarmKey = `${deviceId}:${type}`;
    const alarmNotifier = getAlarmNotifier();

    try {
      // 检查告警收敛
      if (await alarmNotifier.isConverged(alarmKey)) {
        logger.debug('告警已收敛，跳过', { alarmKey });
        return;
      }

      // 检查告警状态机
      const currentState = this.alarmStateMap.get(alarmKey);
      if (currentState === 'triggered') {
        logger.debug('告警已触发，跳过', { alarmKey });
        return;
      }

      // 创建告警记录
      await prisma.alarm.create({
        data: {
          deviceId,
          type,
          level,
          message: details.message,
          tempValue: details.temp,
          thresholdValue: details.threshold,
          acknowledged: false,
        },
      });

      // 更新告警状态机
      this.alarmStateMap.set(alarmKey, 'triggered');

      // 发送告警通知
      await alarmNotifier.notify(deviceId, type, level, details);

      logger.warn('告警已触发', {
        deviceId,
        type,
        level,
        message: details.message,
      });
    } catch (error) {
      logger.error('触发告警失败', { error, alarmKey });
    }
  }

  /**
   * 启动设备离线检查
   */
  startOfflineCheck() {
    // 每60秒检查一次
    this.offlineCheckInterval = setInterval(() => {
      this.checkDeviceOffline();
    }, 60000);

    logger.info('设备离线检查已启动');
  }

  /**
   * 检查设备离线
   */
  async checkDeviceOffline() {
    const now = Date.now();
    const offlineThreshold = 60000; // 60秒

    for (const [deviceId, lastSeen] of this.lastSeenMap.entries()) {
      if (now - lastSeen > offlineThreshold) {
        // 检查是否已经触发过离线告警
        const alarmKey = `${deviceId}:device_offline`;
        const currentState = this.alarmStateMap.get(alarmKey);
        
        if (currentState !== 'triggered') {
          await this.triggerAlarm(deviceId, 'device_offline', 'emergency', {
            temp: null,
            threshold: null,
            message: `设备离线: ${deviceId}已超过60秒未上报数据`,
          });
        }
      }
    }
  }

  /**
   * 清除告警状态（告警恢复时调用）
   */
  async clearAlarmState(deviceId, type) {
    const alarmKey = `${deviceId}:${type}`;
    this.alarmStateMap.delete(alarmKey);
    
    // 更新数据库中的告警状态为已解决
    try {
      await prisma.alarm.updateMany({
        where: {
          deviceId,
          type,
          resolvedAt: null,
        },
        data: {
          resolvedAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('清除告警状态失败', { error, alarmKey });
    }
  }

  /**
   * 获取设备阈值配置
   */
  getThreshold(deviceId) {
    return this.thresholds.get(deviceId);
  }

  /**
   * 更新设备阈值配置
   */
  async updateThreshold(deviceId, config) {
    this.thresholds.set(deviceId, config);
    logger.info('阈值配置已更新', { deviceId, config });
  }

  /**
   * 停止离线检查
   */
  stop() {
    if (this.offlineCheckInterval) {
      clearInterval(this.offlineCheckInterval);
      this.offlineCheckInterval = null;
      logger.info('设备离线检查已停止');
    }
  }
}

// 单例实例
let ruleEngineInstance = null;

/**
 * 获取规则引擎实例
 */
export function getRuleEngine() {
  if (!ruleEngineInstance) {
    ruleEngineInstance = new RuleEngine();
  }
  return ruleEngineInstance;
}

export default RuleEngine;
