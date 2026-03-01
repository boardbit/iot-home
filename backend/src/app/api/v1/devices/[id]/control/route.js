/**
 * 设备控制 API
 * POST /api/v1/devices/:id/control
 * Story 3.6: 远程控制服务
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getControlService, CONTROL_ACTIONS } from '@/lib/control/control-service';
import { success, error, validationError } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { withAuthAndPermission } from '@/lib/middleware/auth';
import { PERMISSIONS } from '@/lib/auth/rbac';
import { z } from 'zod';

// 控制请求体验证
const controlSchema = z.object({
  action: z.enum([
    CONTROL_ACTIONS.HEATER_ON,
    CONTROL_ACTIONS.HEATER_OFF,
    CONTROL_ACTIONS.PUMP_ON,
    CONTROL_ACTIONS.PUMP_OFF,
    CONTROL_ACTIONS.AUTO,
    CONTROL_ACTIONS.RESET,
  ]),
  params: z.object({}).optional().default({}),
});

/**
 * 发送控制指令
 * POST /api/v1/devices/:id/control
 */
async function sendControl(request, { params }) {
  try {
    // Next.js 15+ params is a Promise
    const { id: deviceId } = await params;
    const body = await request.json();
    const userId = request.user?.userId;

    // 验证设备是否存在
    const device = await prisma.device.findUnique({
      where: { deviceId },
    });

    if (!device) {
      return NextResponse.json(
        error('设备不存在', 404),
        { status: 404 }
      );
    }

    // 验证请求体
    const validation = controlSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      return NextResponse.json(
        validationError('输入数据验证失败', errors),
        { status: 400 }
      );
    }

    const { action, params: controlParams } = validation.data;

    // 发送控制指令
    const controlService = getControlService();
    const result = await controlService.sendControl(
      deviceId,
      action,
      controlParams,
      userId
    );

    logger.info('控制指令发送成功', {
      deviceId,
      action,
      userId,
    });

    return NextResponse.json(
      success(result, '控制指令已发送'),
      { status: 200 }
    );
  } catch (err) {
    logger.error('发送控制指令失败:', err);
    return NextResponse.json(
      error(err.message || '发送控制指令失败', 500),
      { status: 500 }
    );
  }
}

/**
 * 获取设备控制状态
 * GET /api/v1/devices/:id/control
 */
async function getControlStatus(request, { params }) {
  try {
    // Next.js 15+ params is a Promise
    const { id: deviceId } = await params;

    // 验证设备是否存在
    const device = await prisma.device.findUnique({
      where: { deviceId },
    });

    if (!device) {
      return NextResponse.json(
        error('设备不存在', 404),
        { status: 404 }
      );
    }

    // 获取控制状态
    const controlService = getControlService();
    const state = await controlService.getControlState(deviceId);

    return NextResponse.json(
      success(state),
      { status: 200 }
    );
  } catch (err) {
    logger.error('获取控制状态失败:', err);
    return NextResponse.json(
      error('获取控制状态失败', 500),
      { status: 500 }
    );
  }
}

// 导出路由处理器
export const POST = withAuthAndPermission(PERMISSIONS.DEVICES_CONTROL)(sendControl);
export const GET = withAuthAndPermission(PERMISSIONS.DEVICES_READ)(getControlStatus);
