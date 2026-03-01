import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { createDeviceSchema } from '@/lib/validations/device';
import logger from '@/lib/utils/logger';
import { ZodError } from 'zod';
import { DeviceStatus } from '@prisma/client';
import { withAuth, requireRoles } from '@/lib/middleware/auth';

/**
 * POST /api/v1/devices - 注册新设备
 * 需要权限：ADMIN, OPERATOR
 */
async function createDevice(request) {
  try {
    const body = await request.json();
    const validated = createDeviceSchema.parse(body);

    // 检查 device_id 是否已存在
    const existing = await prisma.device.findUnique({
      where: { deviceId: validated.deviceId },
    });

    if (existing) {
      return NextResponse.json(
        { code: 409, message: 'Device ID already exists', data: null },
        { status: 409 }
      );
    }

    // 创建设备（事务操作）
    const device = await prisma.$transaction(async (tx) => {
      // 1. 创建设备
      const newDevice = await tx.device.create({
        data: {
          deviceId: validated.deviceId,
          name: validated.name,
          location: validated.location,
          firmwareVersion: validated.firmwareVersion,
          status: DeviceStatus.OFFLINE,
        },
      });

      // 2. 创建默认传感器配置（4组×4路=16路）
      const sensorConfigs = [];
      for (let groupId = 1; groupId <= 4; groupId++) {
        for (let sensorId = 1; sensorId <= 4; sensorId++) {
          sensorConfigs.push({
            deviceId: validated.deviceId,
            groupId,
            sensorId,
            name: `传感器 ${groupId}-${sensorId}`,
            location: `位置 ${groupId}-${sensorId}`,
            enabled: true,
          });
        }
      }
      await tx.sensorConfig.createMany({ data: sensorConfigs });

      // 3. 创建默认阈值配置
      await tx.thresholdConfig.create({
        data: {
          deviceId: validated.deviceId,
          ch3Threshold: 25.0,        // CH3: 25℃报警
          ch4StartThreshold: 22.0,   // CH4: 22℃启动加热
          ch4StopThreshold: 60.0,    // CH4: 60℃停止加热
          ch5Trigger35: false,
          ch5Trigger45: false,
          ch5Trigger55: false,
          ch5Duration: 120,          // 2分钟
          ch6Enabled: true,
          hysteresis: 2.0,
        },
      });

      return newDevice;
    });

    logger.info(`Device registered: ${device.deviceId} by user ${request.user?.userId}`);

    return NextResponse.json({
      code: 201,
      message: 'Device registered successfully',
      data: device,
    }, { status: 201 });

  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { code: 400, message: 'Validation error', data: error.errors },
        { status: 400 }
      );
    }

    logger.error('Failed to register device', error);
    return NextResponse.json(
      { code: 500, message: 'Internal server error', data: null },
      { status: 500 }
    );
  }
}

/**
 * GET /api/v1/devices - 查询设备列表
 * 需要认证：任何已登录用户
 */
async function getDevices(request) {
  try {
    const { searchParams } = new URL(request.url);
    
    // 解析查询参数
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100);
    const status = searchParams.get('status');
    const search = searchParams.get('search') || '';

    // 构建 where 条件
    const where = {};
    
    if (status) {
      where.status = status;
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { location: { contains: search } },
        { deviceId: { contains: search } },
      ];
    }

    // 执行查询
    const [devices, total] = await Promise.all([
      prisma.device.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { lastSeen: 'desc' },
        select: {
          id: true,
          deviceId: true,
          name: true,
          location: true,
          status: true,
          firmwareVersion: true,
          lastSeen: true,
          createdAt: true,
          _count: {
            select: { sensorConfigs: true },
          },
        },
      }),
      prisma.device.count({ where }),
    ]);

    logger.debug(`User ${request.user?.userId} fetched devices list`);

    return NextResponse.json({
      code: 200,
      message: 'Success',
      data: {
        list: devices,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });

  } catch (error) {
    logger.error('Failed to fetch devices', error);
    return NextResponse.json(
      { code: 500, message: 'Internal server error', data: null },
      { status: 500 }
    );
  }
}

// 导出带认证的路由处理器
export const POST = requireRoles(['ADMIN', 'OPERATOR'])(createDevice);
export const GET = withAuth(getDevices);
