/**
 * MQTT 健康检查 API
 * GET /api/v1/health/mqtt
 * Story 3.5: MQTT消息处理服务
 */

import { NextResponse } from 'next/server';
import { getMQTTService } from '@/lib/mqtt/service';
import { getAlarmNotifier } from '@/lib/mqtt/alarm-notifier';
import logger from '@/lib/utils/logger';

/**
 * @swagger
 * /api/v1/health/mqtt:
 *   get:
 *     summary: MQTT服务健康检查
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: 服务正常
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: integer
 *                 data:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                       example: "healthy"
 *                     mqtt:
 *                       type: object
 *                       properties:
 *                         connected:
 *                           type: boolean
 *                         reconnect_attempts:
 *                           type: integer
 *                     alarm_notifier:
 *                       type: object
 *                       properties:
 *                         cache_size:
 *                           type: integer
 *                         convergence_window:
 *                           type: integer
 *       503:
 *         description: 服务不可用
 */
export async function GET() {
  try {
    const mqttService = getMQTTService();
    const alarmNotifier = getAlarmNotifier();

    // 获取 MQTT 连接状态
    const mqttStatus = mqttService.getConnectionStatus();

    // 获取告警通知服务统计
    const notifierStats = alarmNotifier.getStats();

    const response = {
      status: mqttStatus.connected ? 'healthy' : 'unhealthy',
      mqtt: {
        connected: mqttStatus.connected,
        reconnect_attempts: mqttStatus.reconnectAttempts,
      },
      alarm_notifier: {
        cache_size: notifierStats.cacheSize,
        convergence_window: notifierStats.convergenceWindow,
      },
      timestamp: new Date().toISOString(),
    };

    // 如果 MQTT 未连接，返回 503
    if (!mqttStatus.connected) {
      return NextResponse.json(
        {
          code: 503,
          message: 'MQTT service unavailable',
          data: response,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        code: 0,
        message: 'success',
        data: response,
      },
      { status: 200 }
    );
  } catch (error) {
    logger.error('MQTT健康检查失败', { error });
    return NextResponse.json(
      {
        code: 500,
        message: 'Internal server error',
        data: null,
      },
      { status: 500 }
    );
  }
}
