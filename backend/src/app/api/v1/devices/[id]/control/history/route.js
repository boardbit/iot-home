/**
 * 设备控制历史 API
 * GET /api/v1/devices/:id/control/history
 * Story 3.6: 远程控制服务
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { paginated, error } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { withAuthAndPermission } from '@/lib/middleware/auth';
import { PERMISSIONS } from '@/lib/auth/rbac';

/**
 * 获取控制历史记录
 * GET /api/v1/devices/:id/control/history?page=1&pageSize=20
 */
async function getControlHistory(request, { params }) {
  try {
    const { id: deviceId } = params;
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get('page')) || 1;
    const pageSize = parseInt(searchParams.get('pageSize')) || 20;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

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

    // 构建查询条件
    const where = {
      deviceId,
      action: {
        startsWith: 'CONTROL_',
      },
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    // 查询控制记录
    const [logs, total] = await Promise.all([
      prisma.operationLog.findMany({
        where,
        include: {
          user: {
            select: {
              username: true,
            },
          },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: {
          createdAt: 'desc',
        },
      }),
      prisma.operationLog.count({ where }),
    ]);

    // 格式化记录
    const formattedLogs = logs.map((log) => ({
      id: log.id,
      action: log.action.replace('CONTROL_', ''),
      details: log.details ? JSON.parse(log.details) : null,
      result: log.result,
      operator: log.user?.username || 'System',
      createdAt: log.createdAt,
    }));

    return NextResponse.json(
      paginated(formattedLogs, total, page, pageSize),
      { status: 200 }
    );
  } catch (err) {
    logger.error('获取控制历史失败:', err);
    return NextResponse.json(
      error('获取控制历史失败', 500),
      { status: 500 }
    );
  }
}

// 导出路由处理器
export const GET = withAuthAndPermission(PERMISSIONS.DEVICES_READ)(getControlHistory);
