/**
 * 获取当前用户信息 API
 * GET /api/v1/auth/me
 * Story 3.7: 用户认证与权限
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { success, error } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { withAuth } from '@/lib/middleware/auth';
import { getRolePermissions } from '@/lib/auth/rbac';

/**
 * 获取当前用户信息
 */
async function getCurrentUser(request) {
  try {
    const { userId, role } = request.user;

    // 查询用户详细信息
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        enabled: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      logger.warn('获取用户信息失败: 用户不存在', { userId });
      return NextResponse.json(
        error('用户不存在', 404),
        { status: 404 }
      );
    }

    // 获取权限列表
    const permissions = getRolePermissions(role);

    logger.debug('获取用户信息成功', { userId, username: user.username });

    return NextResponse.json(
      success({
        ...user,
        permissions,
      }, '获取成功'),
      { status: 200 }
    );
  } catch (err) {
    logger.error('获取用户信息失败:', err);
    return NextResponse.json(
      error('获取用户信息失败', 500),
      { status: 500 }
    );
  }
}

// 使用认证中间件包装
export const GET = withAuth(getCurrentUser);
