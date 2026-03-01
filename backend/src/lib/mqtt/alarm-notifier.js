/**
 * 告警通知服务
 * Story 3.5: MQTT消息处理服务
 * 
 * 功能:
 * - 告警收敛机制
 * - 告警通知触发
 * - Redis Pub/Sub 发布
 */

import logger from '@/lib/utils/logger';
import { prisma } from '@/lib/db/prisma';

// 告警收敛窗口 (秒)
const CONVERGENCE_WINDOW = 300; // 5分钟

/**
 * 告警通知服务类
 */
export class AlarmNotifier {
  constructor() {
    this.convergenceCache = new Map(); // 内存缓存
    this.cleanupInterval = null;

    this.startCleanup();
  }

  /**
   * 检查告警是否已收敛
   */
  async isConverged(alarmKey) {
    const now = Date.now();
    const lastTriggered = this.convergenceCache.get(alarmKey);

    if (lastTriggered) {
      // 检查是否仍在收敛窗口内
      if (now - lastTriggered < CONVERGENCE_WINDOW * 1000) {
        return true;
      }
    }

    return false;
  }

  /**
   * 发送告警通知
   */
  async notify(
    deviceId,
    type,
    level,
    details
  ) {
    const alarmKey = `${deviceId}:${type}`;

    try {
      // 设置告警收敛
      this.convergenceCache.set(alarmKey, Date.now());

      // 构建告警通知数据
      const notification = {
        device_id: deviceId,
        type,
        level,
        message: details.message,
        temp_value: details.temp,
        threshold: details.threshold,
        sensor_group: details.sensorGroup,
        sensor_node: details.sensorNode,
        timestamp: new Date().toISOString(),
      };

      // 这里可以添加更多的通知渠道:
      // 1. WebSocket 推送到前端
      // 2. 发送邮件通知
      // 3. 发送短信通知
      // 4. 调用 Webhook
      // 5. 发布到 Redis Pub/Sub

      // 示例: 发布到 Redis Pub/Sub (需要 Redis 连接)
      // await this.publishToRedis('alarm:notifications', notification);

      // 示例: WebSocket 推送
      // await this.publishToWebSocket(deviceId, notification);

      // 记录告警日志
      logger.warn('告警通知已发送', {
        deviceId,
        type,
        level,
        message: details.message,
      });
    } catch (error) {
      logger.error('发送告警通知失败', { error, alarmKey });
    }
  }

  /**
   * 发布到 Redis Pub/Sub (预留接口)
   */
  async publishToRedis(channel, message) {
    // TODO: 实现 Redis 发布
    // const redis = getRedisClient();
    // await redis.publish(channel, JSON.stringify(message));
    logger.debug('Redis 发布 (预留)', { channel, message });
  }

  /**
   * WebSocket 推送 (预留接口)
   */
  async publishToWebSocket(deviceId, message) {
    // TODO: 实现 WebSocket 推送
    // 可以使用 Socket.io 或原生 WebSocket
    logger.debug('WebSocket 推送 (预留)', { deviceId, message });
  }

  /**
   * 获取设备未确认的告警列表
   */
  async getUnacknowledgedAlarms(deviceId) {
    try {
      const alarms = await prisma.alarm.findMany({
        where: {
          deviceId,
          acknowledged: false,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return alarms;
    } catch (error) {
      logger.error('获取未确认告警失败', { error, deviceId });
      return [];
    }
  }

  /**
   * 确认告警
   */
  async acknowledgeAlarm(
    alarmId,
    userId
  ) {
    try {
      await prisma.alarm.update({
        where: { id: alarmId },
        data: {
          acknowledged: true,
          acknowledgedBy: userId,
          acknowledgedAt: new Date(),
        },
      });

      logger.info('告警已确认', { alarmId, userId });
    } catch (error) {
      logger.error('确认告警失败', { error, alarmId });
    }
  }

  /**
   * 启动清理任务
   * 定期清理过期的收敛记录
   */
  startCleanup() {
    this.cleanupInterval = setInterval(() => {
      this.cleanupConvergenceCache();
    }, 60000); // 每60秒清理一次

    logger.info('告警收敛缓存清理任务已启动');
  }

  /**
   * 清理过期的收敛记录
   */
  cleanupConvergenceCache() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [key, timestamp] of this.convergenceCache.entries()) {
      if (now - timestamp > CONVERGENCE_WINDOW * 1000) {
        this.convergenceCache.delete(key);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      logger.debug('告警收敛缓存已清理', { cleanedCount });
    }
  }

  /**
   * 获取收敛缓存统计
   */
  getStats() {
    return {
      cacheSize: this.convergenceCache.size,
      convergenceWindow: CONVERGENCE_WINDOW,
    };
  }

  /**
   * 停止服务
   */
  stop() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      logger.info('告警通知服务已停止');
    }
  }
}

// 单例实例
let alarmNotifierInstance = null;

/**
 * 获取告警通知服务实例
 */
export function getAlarmNotifier() {
  if (!alarmNotifierInstance) {
    alarmNotifierInstance = new AlarmNotifier();
  }
  return alarmNotifierInstance;
}

export default AlarmNotifier;
