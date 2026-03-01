/**
 * 设备历史温度数据 API
 * GET /api/v1/devices/:id/temperatures - 获取指定设备的历史温度数据
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { success, error } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { verifyToken, extractTokenFromHeader } from '@/lib/utils/jwt';

export async function GET(request, { params }) {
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

    // Next.js 15+ params is a Promise
    const { id: deviceId } = await params;
    const { searchParams } = new URL(request.url);
    const sensorId = searchParams.get('sensorId');
    const groupId = searchParams.get('groupId');
    const startTime = searchParams.get('startTime');
    const endTime = searchParams.get('endTime');
    const limit = Math.min(parseInt(searchParams.get('limit')) || 100, 1000);

    const device = await prisma.device.findUnique({ where: { deviceId } });
    if (!device) {
      return NextResponse.json(error('Device not found', 404), { status: 404 });
    }

    const where = { deviceId };
    if (sensorId) where.sensorId = parseInt(sensorId);
    if (groupId) where.groupId = parseInt(groupId);
    
    if (startTime || endTime) {
      where.timestamp = {};
      if (startTime) where.timestamp.gte = new Date(startTime);
      if (endTime) where.timestamp.lte = new Date(endTime);
    }

    const temperatures = await prisma.telemetryData.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit,
      select: {
        id: true,
        deviceId: true,
        groupId: true,
        sensorId: true,
        temperature: true,
        battery: true,
        signal: true,
        timestamp: true,
      },
    });

    logger.debug('Temperature history queried', { deviceId, count: temperatures.length });

    return NextResponse.json(success(temperatures), { status: 200 });
  } catch (err) {
    logger.error('Failed to query temperature history', { error: err.message });
    return NextResponse.json(error('Failed to query temperature history', 500), { status: 500 });
  }
}
