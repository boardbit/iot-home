import { NextResponse } from 'next/server';
import { success, error } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { checkPrismaHealth } from '@/lib/db/prisma';
import { checkInfluxDBHealth } from '@/lib/db/influxdb';

/**
 * @swagger
 * /api/v1/health:
 *   get:
 *     summary: 健康检查
 *     description: 检查系统运行状态和依赖服务连接
 *     tags:
 *       - System
 *     responses:
 *       200:
 *         description: 系统正常运行
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: integer
 *                   example: 200
 *                 message:
 *                   type: string
 *                   example: Service is healthy
 *                 data:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                       example: healthy
 *                     version:
 *                       type: string
 *                       example: 1.0.0
 *                     uptime:
 *                       type: number
 *                       description: 服务运行时间(秒)
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                     services:
 *                       type: object
 *                       properties:
 *                         postgres:
 *                           type: string
 *                           example: connected
 *                         influxdb:
 *                           type: string
 *                           example: connected
 *                         mqtt:
 *                           type: string
 *                           example: connected
 *       503:
 *         description: 服务不可用
 */

// 服务启动时间
const startTime = Date.now();

export async function GET() {
  try {
    const uptime = Math.floor((Date.now() - startTime) / 1000);

    // 检查关键服务状态
    const services = {};

    // 检查 PostgreSQL 连接
    try {
      const postgresHealthy = await checkPrismaHealth();
      services.postgres = postgresHealthy ? 'connected' : 'disconnected';
    } catch {
      services.postgres = 'disconnected';
    }

    // 检查 InfluxDB 连接
    try {
      const influxHealthy = await checkInfluxDBHealth();
      services.influxdb = influxHealthy ? 'connected' : 'disconnected';
    } catch {
      services.influxdb = 'disconnected';
    }

    // 检查 MQTT 连接 (Story 3.5 实现)
    try {
      // mqttClient.connected
      services.mqtt = 'not_configured';
    } catch {
      services.mqtt = 'disconnected';
    }

    // 确定整体状态 - 只检查 PostgreSQL 作为关键服务
    const criticalServices = ['postgres'];
    const criticalHealthy = criticalServices.every((s) => services[s] === 'connected');
    const status = criticalHealthy ? 'healthy' : 'degraded';

    const healthData = {
      status,
      version: process.env.npm_package_version || '1.0.0',
      uptime,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      services,
    };

    logger.debug('Health check requested', {
      uptime,
      status,
      services,
    });

    const responseStatus = criticalHealthy ? 200 : 503;
    return NextResponse.json(success(healthData, 'Service is healthy'), { status: responseStatus });
  } catch (err) {
    logger.error('Health check failed', { error: err });

    return NextResponse.json(error('Service is unhealthy', 503), {
      status: 503,
    });
  }
}
