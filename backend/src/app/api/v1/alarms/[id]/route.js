/**
 * 单个告警管理 API
 * GET /api/v1/alarms/:id - 获取告警详情
 * PATCH /api/v1/alarms/:id - 确认/更新告警
 * DELETE /api/v1/alarms/:id - 删除告警
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { success, error } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { withAuth } from '@/lib/middleware/auth';

/**
 * 获取告警详情
 * GET /api/v1/alarms/:id
 */
export async function GET(request, { params }) {
  return withAuth(request, async (req) => {
    try {
      const { id } = params;
      const alarmId = parseInt(id);

      if (isNaN(alarmId)) {
        return NextResponse.json(
          error('Invalid alarm ID', 400),
          { status: 400 }
        );
      }

      const alarm = await prisma.alarm.findUnique({
        where: { id: alarmId },
        include: {
          device: {
            select: {
              deviceId: true,
              name: true,
              location: true,
            },
          },
          acknowledger: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      });

      if (!alarm) {
        return NextResponse.json(
          error('Alarm not found', 404),
          { status: 404 }
        );
      }

      return NextResponse.json(
        success(alarm),
        { status: 200 }
      );
    } catch (err) {
      logger.error('Failed to get alarm', { error: err, alarmId: params.id });
      return NextResponse.json(
        error('Failed to get alarm', 500),
        { status: 500 }
      );
    }
  });
}

/**
 * 确认或解决告警
 * PATCH /api/v1/alarms/:id
 */
export async function PATCH(request, { params }) {
  return withAuth(request, async (req) => {
    try {
      const { id } = params;
      const alarmId = parseInt(id);
      const userId = req.user?.userId;
      const body = await req.json();
      const { action } = body;

      if (isNaN(alarmId)) {
        return NextResponse.json(
          error('Invalid alarm ID', 400),
          { status: 400 }
        );
      }

      const alarm = await prisma.alarm.findUnique({
        where: { id: alarmId },
      });

      if (!alarm) {
        return NextResponse.json(
          error('Alarm not found', 404),
          { status: 404 }
        );
      }

      let updateData = {};

      if (action === 'acknowledge') {
        // 确认告警
        updateData = {
          acknowledged: true,
          acknowledgedBy: userId,
          acknowledgedAt: new Date(),
        };
      } else if (action === 'resolve') {
        // 解决告警
        updateData = {
          status: 'RESOLVED',
          resolvedAt: new Date(),
        };
      } else {
        return NextResponse.json(
          error('Invalid action. Use "acknowledge" or "resolve"', 400),
          { status: 400 }
        );
      }

      const updatedAlarm = await prisma.alarm.update({
        where: { id: alarmId },
        data: updateData,
        include: {
          device: {
            select: {
              deviceId: true,
              name: true,
            },
          },
          acknowledger: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      });

      logger.info(`Alarm ${action}d`, { 
        alarmId, 
        userId, 
        action 
      });

      return NextResponse.json(
        success(updatedAlarm, `Alarm ${action}d successfully`),
        { status: 200 }
      );
    } catch (err) {
      logger.error('Failed to update alarm', { error: err, alarmId: params.id });
      return NextResponse.json(
        error('Failed to update alarm', 500),
        { status: 500 }
      );
    }
  });
}

/**
 * 删除告警
 * DELETE /api/v1/alarms/:id
 */
export async function DELETE(request, { params }) {
  return withAuth(request, async (req) => {
    try {
      const { id } = params;
      const alarmId = parseInt(id);

      if (isNaN(alarmId)) {
        return NextResponse.json(
          error('Invalid alarm ID', 400),
          { status: 400 }
        );
      }

      const alarm = await prisma.alarm.findUnique({
        where: { id: alarmId },
      });

      if (!alarm) {
        return NextResponse.json(
          error('Alarm not found', 404),
          { status: 404 }
        );
      }

      await prisma.alarm.delete({
        where: { id: alarmId },
      });

      logger.info('Alarm deleted', { alarmId });

      return NextResponse.json(
        success(null, 'Alarm deleted successfully'),
        { status: 200 }
      );
    } catch (err) {
      logger.error('Failed to delete alarm', { error: err, alarmId: params.id });
      return NextResponse.json(
        error('Failed to delete alarm', 500),
        { status: 500 }
      );
    }
  });
}
