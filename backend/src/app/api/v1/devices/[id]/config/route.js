import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { updateConfigSchema } from '@/lib/validations/device';
import { publishConfig } from '@/lib/mqtt/client';
import logger from '@/lib/utils/logger';
import { ZodError } from 'zod';

/**
 * POST /api/v1/devices/[id]/config - 更新设备配置
 */
export async function POST(
  request,
  { params }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = updateConfigSchema.parse(body);

    // 检查设备是否存在
    const device = await prisma.device.findUnique({
      where: { deviceId: id },
      include: { thresholdConfig: true },
    });

    if (!device) {
      return NextResponse.json(
        { code: 404, message: 'Device not found', data: null },
        { status: 404 }
      );
    }

    // 验证阈值逻辑：ch4StartThreshold 必须小于 ch4StopThreshold
    const currentStart = validated.ch4StartThreshold ?? device.thresholdConfig?.ch4StartThreshold ?? 22.0;
    const currentStop = validated.ch4StopThreshold ?? device.thresholdConfig?.ch4StopThreshold ?? 60.0;
    
    if (currentStart >= currentStop) {
      return NextResponse.json(
        { code: 400, message: 'ch4StartThreshold must be less than ch4StopThreshold', data: null },
        { status: 400 }
      );
    }

    // 更新配置（事务操作）
    const result = await prisma.$transaction(async (tx) => {
      // 1. 更新阈值配置
      const thresholdUpdate = {};
      if (validated.ch3Threshold !== undefined) thresholdUpdate.ch3Threshold = validated.ch3Threshold;
      if (validated.ch4StartThreshold !== undefined) thresholdUpdate.ch4StartThreshold = validated.ch4StartThreshold;
      if (validated.ch4StopThreshold !== undefined) thresholdUpdate.ch4StopThreshold = validated.ch4StopThreshold;
      if (validated.ch5Trigger35 !== undefined) thresholdUpdate.ch5Trigger35 = validated.ch5Trigger35;
      if (validated.ch5Trigger45 !== undefined) thresholdUpdate.ch5Trigger45 = validated.ch5Trigger45;
      if (validated.ch5Trigger55 !== undefined) thresholdUpdate.ch5Trigger55 = validated.ch5Trigger55;
      if (validated.ch5Duration !== undefined) thresholdUpdate.ch5Duration = validated.ch5Duration;
      if (validated.ch6Enabled !== undefined) thresholdUpdate.ch6Enabled = validated.ch6Enabled;
      if (validated.hysteresis !== undefined) thresholdUpdate.hysteresis = validated.hysteresis;

      if (Object.keys(thresholdUpdate).length > 0) {
        await tx.thresholdConfig.update({
          where: { deviceId: id },
          data: thresholdUpdate,
        });
      }

      // 2. 更新传感器配置
      if (validated.sensors && validated.sensors.length > 0) {
        for (const sensor of validated.sensors) {
          await tx.sensorConfig.updateMany({
            where: {
              deviceId: id,
              groupId: sensor.groupId,
              sensorId: sensor.sensorId,
            },
            data: {
              name: sensor.name,
              location: sensor.location,
              enabled: sensor.enabled,
            },
          });
        }
      }

      // 3. 记录操作日志
      await tx.operationLog.create({
        data: {
          deviceId: id,
          action: 'UPDATE_CONFIG',
          details: validated,
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      });

      // 4. 获取更新后的完整配置
      const updatedConfig = await tx.thresholdConfig.findUnique({
        where: { deviceId: id },
      });

      return updatedConfig;
    });

    // 5. 下发配置到设备（异步，不阻塞响应）
    publishConfig(id, {
      ch3Threshold: result?.ch3Threshold,
      ch4StartThreshold: result?.ch4StartThreshold,
      ch4StopThreshold: result?.ch4StopThreshold,
      ch5Trigger35: result?.ch5Trigger35,
      ch5Trigger45: result?.ch5Trigger45,
      ch5Trigger55: result?.ch5Trigger55,
      ch5Duration: result?.ch5Duration,
      ch6Enabled: result?.ch6Enabled,
      hysteresis: result?.hysteresis,
      timestamp: Date.now(),
    });

    logger.info(`Device config updated: ${id}`);

    return NextResponse.json({
      code: 200,
      message: 'Configuration updated successfully',
      data: result,
    });

  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { code: 400, message: 'Validation error', data: error.errors },
        { status: 400 }
      );
    }

    logger.error(`Failed to update config for device`, error);
    return NextResponse.json(
      { code: 500, message: 'Internal server error', data: null },
      { status: 500 }
    );
  }
}

/**
 * GET /api/v1/devices/[id]/config - 获取设备配置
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
      data: {
        deviceId: device.deviceId,
        name: device.name,
        sensors: device.sensorConfigs,
        threshold: device.thresholdConfig,
      },
    });

  } catch (error) {
    logger.error(`Failed to fetch device config`, error);
    return NextResponse.json(
      { code: 500, message: 'Internal server error', data: null },
      { status: 500 }
    );
  }
}
