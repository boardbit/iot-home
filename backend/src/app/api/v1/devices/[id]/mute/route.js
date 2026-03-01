/**
 * 设备消音 API
 * POST /api/v1/devices/:id/mute
 * Story 3.6: 远程控制服务
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getControlService } from '@/lib/control/control-service';
import { success, error } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { withAuthAndPermission } from '@/lib/middleware/auth';
import { PERMISSIONS } from '@/lib/auth/rbac';

/**
 * 消音操作
 * POST /api/v1/devices/:id/mute
 */
async function muteDevice(request, { params }) {
  try {
    const { id: deviceId } = params;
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

    // 执行消音
    const controlService = getControlService();
    const result = await controlService.mute(deviceId, userId);

    logger.info('消音指令发送成功', {
      deviceId,
      userId,
    });

    return NextResponse.json(
      success(result, '消音指令已发送'),
      { status: 200 }
    );
  } catch (err) {
    logger.error('消音失败:', err);
    return NextResponse.json(
      error(err.message || '消音失败', 500),
      { status: 500 }
    );
  }
}

// 导出路由处理器
export const POST = withAuthAndPermission(PERMISSIONS.DEVICES_CONTROL)(muteDevice);
