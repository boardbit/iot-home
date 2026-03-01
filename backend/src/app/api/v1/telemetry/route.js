/**
 * 遥测数据 API
 * GET /api/v1/telemetry - 获取遥测数据
 * POST /api/v1/telemetry - 上报遥测数据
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
    const pageSize = Math.min(parseInt(searchParams.get('pageSize')) || 50, 100);
    const deviceId = searchParams.get('deviceId');
    const sensorId = searchParams.get('sensorId');
    const groupId = searchParams.get('groupId');
    const startTime = searchParams.get('startTime');
    const endTime = searchParams.get('endTime');

    const where = {};
    if (deviceId) where.deviceId = deviceId;
    if (sensorId) where.sensorId = parseInt(sensorId);
    if (groupId) where.groupId = parseInt(groupId);
    
    if (startTime || endTime) {
      where.timestamp = {};
      if (startTime) where.timestamp.gte = new Date(startTime);
      if (endTime) where.timestamp.lte = new Date(endTime);
    }

    const total = await prisma.telemetryData.count({ where });

    const data = await prisma.telemetryData.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        device: { select: { deviceId: true, name: true } },
      },
    });

    logger.debug('Telemetry data queried', { count: data.length, total, page });

    return NextResponse.json(paginated(data, total, page, pageSize), { status: 200 });
  } catch (err) {
    logger.error('Failed to query telemetry', { error: err.message });
    return NextResponse.json(error('Failed to query telemetry data', 500), { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { deviceId, groupId, sensorId, temperature, battery, signal, timestamp } = body;

    if (!deviceId || groupId === undefined || sensorId === undefined || temperature === undefined) {
      return NextResponse.json(
        error('Missing required fields', 400),
        { status: 400 }
      );
    }

    const device = await prisma.device.findUnique({ where: { deviceId } });
    if (!device) {
      return NextResponse.json(error('Device not found', 404), { status: 404 });
    }

    const telemetry = await prisma.telemetryData.create({
      data: {
        deviceId,
        groupId: parseInt(groupId),
        sensorId: parseInt(sensorId),
        temperature: parseFloat(temperature),
        battery: battery !== undefined ? parseInt(battery) : null,
        signal: signal !== undefined ? parseInt(signal) : null,
        timestamp: timestamp ? new Date(timestamp) : new Date(),
      },
    });

    logger.debug('Telemetry created', { deviceId, temperature });

    return NextResponse.json(success(telemetry, 'Telemetry created'), { status: 201 });
  } catch (err) {
    logger.error('Failed to create telemetry', { error: err.message });
    return NextResponse.json(error('Failed to create telemetry', 500), { status: 500 });
  }
}
