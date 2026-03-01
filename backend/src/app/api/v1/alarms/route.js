/**
 * 告警管理 API
 * GET /api/v1/alarms - 获取告警列表
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { success, error, paginated } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { verifyToken, extractTokenFromHeader } from '@/lib/utils/jwt';

/**
 * 获取告警列表
 * GET /api/v1/alarms
 */
export async function GET(request) {
  try {
    // 验证认证
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);
    
    if (!token) {
      return NextResponse.json(
        error('未提供认证令牌', 401),
        { status: 401 }
      );
    }
    
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        error('认证令牌无效或已过期', 401),
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    
    // 分页参数
    const page = parseInt(searchParams.get('page')) || 1;
    const pageSize = Math.min(parseInt(searchParams.get('pageSize')) || 20, 100);
    
    // 过滤参数
    const deviceId = searchParams.get('deviceId');
    const level = searchParams.get('level');
    const type = searchParams.get('type');
    const acknowledged = searchParams.get('acknowledged');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // 构建过滤条件
    const where = {};
    
    if (deviceId) where.deviceId = deviceId;
    if (level) where.level = level;
    if (type) where.type = type;
    
    if (acknowledged !== null && acknowledged !== undefined) {
      where.acknowledged = acknowledged === 'true';
    }
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const total = await prisma.alarm.count({ where });

    // 使用原始查询避免枚举问题
    let alarms;
    if (Object.keys(where).length === 0) {
      // 无条件查询
      alarms = await prisma.$queryRaw`
        SELECT 
          a.id, a.device_id as deviceId, a.type, a.level, a.message,
          a.temp_value as tempValue, a.threshold_value as thresholdValue,
          a.acknowledged, a.acknowledged_by as acknowledgedBy,
          a.acknowledged_at as acknowledgedAt, a.resolved_at as resolvedAt,
          a.created_at as createdAt,
          d.device_id as device_deviceId, d.name as device_name
        FROM alarms a
        LEFT JOIN devices d ON a.device_id = d.device_id
        ORDER BY a.created_at DESC
        LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
      `;
    } else {
      // 使用 Prisma 查询
      alarms = await prisma.alarm.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
    }

    logger.debug('Alarms queried', { count: alarms.length, total, page });

    return NextResponse.json(
      paginated(alarms, total, page, pageSize),
      { status: 200 }
    );
  } catch (err) {
    logger.error('Failed to query alarms', { error: err.message });
    return NextResponse.json(
      error('Failed to query alarms: ' + err.message, 500),
      { status: 500 }
    );
  }
}

/**
 * 创建告警
 * POST /api/v1/alarms
 */
export async function POST(request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);
    
    if (!token) {
      return NextResponse.json(error('未提供认证令牌', 401), { status: 401 });
    }
    
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(error('认证令牌无效', 401), { status: 401 });
    }

    const body = await request.json();
    const { deviceId, type, level, message, tempValue, thresholdValue } = body;

    if (!deviceId || !type || !level || !message) {
      return NextResponse.json(
        error('Missing required fields', 400),
        { status: 400 }
      );
    }

    const alarm = await prisma.alarm.create({
      data: {
        deviceId,
        type,
        level,
        message,
        tempValue: tempValue ? parseFloat(tempValue) : null,
        thresholdValue: thresholdValue ? parseFloat(thresholdValue) : null,
        acknowledged: false,
      },
    });

    logger.info('Alarm created', { alarmId: alarm.id, deviceId, type, level });

    return NextResponse.json(
      success(alarm, 'Alarm created successfully'),
      { status: 201 }
    );
  } catch (err) {
    logger.error('Failed to create alarm', { error: err.message });
    return NextResponse.json(error('Failed to create alarm: ' + err.message, 500), { status: 500 });
  }
}
