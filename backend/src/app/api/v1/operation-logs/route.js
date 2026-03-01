/**
 * 操作日志 API
 * GET /api/v1/operation-logs - 获取操作日志列表
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { success, error, paginated } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { verifyToken, extractTokenFromHeader } from '@/lib/utils/jwt';

export async function GET(request) {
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

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const pageSize = Math.min(parseInt(searchParams.get('pageSize')) || 20, 100);
    const userId = searchParams.get('userId');
    const deviceId = searchParams.get('deviceId');
    const action = searchParams.get('action');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const where = {};
    if (userId) where.userId = parseInt(userId);
    if (deviceId) where.deviceId = deviceId;
    if (action) where.action = { contains: action };
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const total = await prisma.operationLog.count({ where });

    const logs = await prisma.operationLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: { select: { id: true, username: true } },
        device: { select: { deviceId: true, name: true } },
      },
    });

    logger.debug('Operation logs queried', { count: logs.length, total, page });

    return NextResponse.json(paginated(logs, total, page, pageSize), { status: 200 });
  } catch (err) {
    logger.error('Failed to query operation logs', { error: err.message });
    return NextResponse.json(error('Failed to query operation logs', 500), { status: 500 });
  }
}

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
    const userId = decoded.userId;
    const { deviceId, action, details, ipAddress } = body;

    if (!action) {
      return NextResponse.json(error('Missing required field: action', 400), { status: 400 });
    }

    const log = await prisma.operationLog.create({
      data: {
        userId,
        deviceId: deviceId || null,
        action,
        details: details || {},
        ipAddress: ipAddress || request.headers.get('x-forwarded-for') || 'unknown',
      },
      include: {
        user: { select: { id: true, username: true } },
        device: { select: { deviceId: true, name: true } },
      },
    });

    logger.debug('Operation log created', { logId: log.id, userId, action });

    return NextResponse.json(success(log, 'Operation log created'), { status: 201 });
  } catch (err) {
    logger.error('Failed to create operation log', { error: err.message });
    return NextResponse.json(error('Failed to create operation log', 500), { status: 500 });
  }
}
