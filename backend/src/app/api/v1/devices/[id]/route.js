import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { updateDeviceSchema } from '@/lib/validations/device';
import logger from '@/lib/utils/logger';
import { ZodError } from 'zod';

/**
 * GET /api/v1/devices/[id] - 查询设备详情
 */
export async function GET(
  request,
  { params }
) {
  try {
    const { id } = await params;
    
    const device = await prisma.device.findUnique({
      where: { deviceId: id },
      include: {
        sensorConfigs: {
          orderBy: [
            { groupId: 'asc' },
            { sensorId: 'asc' },
          ],
        },
        thresholdConfig: true,
        alarms: {
          where: { acknowledged: false },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!device) {
      return NextResponse.json(
        { code: 404, message: 'Device not found', data: null },
        { status: 404 }
      );
    }

    return NextResponse.json({
      code: 200,
      message: 'Success',
      data: device,
    });

  } catch (error) {
    logger.error(`Failed to fetch device`, error);
    return NextResponse.json(
      { code: 500, message: 'Internal server error', data: null },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/v1/devices/[id] - 更新设备信息
 */
export async function PUT(
  request,
  { params }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = updateDeviceSchema.parse(body);

    // 检查设备是否存在
    const existing = await prisma.device.findUnique({
      where: { deviceId: id },
    });

    if (!existing) {
      return NextResponse.json(
        { code: 404, message: 'Device not found', data: null },
        { status: 404 }
      );
    }

    // 更新设备
    const device = await prisma.$transaction(async (tx) => {
      const updated = await tx.device.update({
        where: { deviceId: id },
        data: validated,
      });

      // 记录操作日志
      await tx.operationLog.create({
        data: {
          deviceId: id,
          action: 'UPDATE_DEVICE',
          details: validated,
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      });

      return updated;
    });

    logger.info(`Device updated: ${id}`);

    return NextResponse.json({
      code: 200,
      message: 'Device updated successfully',
      data: device,
    });

  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { code: 400, message: 'Validation error', data: error.errors },
        { status: 400 }
      );
    }

    logger.error(`Failed to update device`, error);
    return NextResponse.json(
      { code: 500, message: 'Internal server error', data: null },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/v1/devices/[id] - 删除设备
 */
export async function DELETE(
  request,
  { params }
) {
  try {
    const { id } = await params;
    
    // 检查设备是否存在
    const existing = await prisma.device.findUnique({
      where: { deviceId: id },
    });

    if (!existing) {
      return NextResponse.json(
        { code: 404, message: 'Device not found', data: null },
        { status: 404 }
      );
    }

    // 软删除（标记为删除状态并删除数据）
    await prisma.$transaction(async (tx) => {
      // 删除传感器配置
      await tx.sensorConfig.deleteMany({
        where: { deviceId: id },
      });

      // 删除阈值配置
      await tx.thresholdConfig.delete({
        where: { deviceId: id },
      });

      // 删除设备
      await tx.device.delete({
        where: { deviceId: id },
      });

      // 记录操作日志
      await tx.operationLog.create({
        data: {
          deviceId: id,
          action: 'DELETE_DEVICE',
          details: { deletedAt: new Date().toISOString() },
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      });
    });

    logger.info(`Device deleted: ${id}`);

    return NextResponse.json({
      code: 200,
      message: 'Device deleted successfully',
      data: { deviceId: id, deleted: true },
    });

  } catch (error) {
    logger.error(`Failed to delete device`, error);
    return NextResponse.json(
      { code: 500, message: 'Internal server error', data: null },
      { status: 500 }
    );
  }
}
