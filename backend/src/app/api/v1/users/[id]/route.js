/**
 * 用户详情 API
 * GET    /api/v1/users/:id - 获取用户详情
 * PUT    /api/v1/users/:id - 更新用户信息
 * DELETE /api/v1/users/:id - 删除用户
 * Story 3.7: 用户认证与权限
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { success, error, validationError } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { withAuthAndPermission } from '@/lib/middleware/auth';
import { PERMISSIONS } from '@/lib/auth/rbac';
import { hashPassword, checkPasswordStrength } from '@/lib/utils/password';
import { z } from 'zod';

// 更新用户验证
const updateUserSchema = z.object({
  email: z.string().email().max(100).optional(),
  role: z.enum(['ADMIN', 'OPERATOR', 'VIEWER']).optional(),
  enabled: z.boolean().optional(),
  password: z.string().min(8).max(100).optional(),
});

/**
 * 获取用户详情
 * GET /api/v1/users/:id
 */
async function getUser(request, { params }) {
  try {
    const { id } = params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      return NextResponse.json(
        error('无效的用户ID', 400),
        { status: 400 }
      );
    }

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
      return NextResponse.json(
        error('用户不存在', 404),
        { status: 404 }
      );
    }

    return NextResponse.json(
      success(user),
      { status: 200 }
    );
  } catch (err) {
    logger.error('获取用户详情失败:', err);
    return NextResponse.json(
      error('获取用户详情失败', 500),
      { status: 500 }
    );
  }
}

/**
 * 更新用户信息
 * PUT /api/v1/users/:id
 */
async function updateUser(request, { params }) {
  try {
    const { id } = params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      return NextResponse.json(
        error('无效的用户ID', 400),
        { status: 400 }
      );
    }

    const body = await request.json();

    // 验证请求体
    const validation = updateUserSchema.safeParse(body);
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

    const { email, role, enabled, password } = validation.data;

    // 检查用户是否存在
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      return NextResponse.json(
        error('用户不存在', 404),
        { status: 404 }
      );
    }

    // 检查邮箱是否被其他用户使用
    if (email && email !== existingUser.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email },
      });
      if (emailExists) {
        return NextResponse.json(
          error('邮箱已被其他用户使用', 409),
          { status: 409 }
        );
      }
    }

    // 构建更新数据
    const updateData = {};
    if (email !== undefined) updateData.email = email;
    if (role !== undefined) updateData.role = role;
    if (enabled !== undefined) updateData.enabled = enabled;
    
    // 如果提供了密码，验证强度并加密
    if (password) {
      const passwordCheck = checkPasswordStrength(password);
      if (!passwordCheck.isValid) {
        return NextResponse.json(
          validationError('密码不符合安全要求', {
            password: passwordCheck.errors,
          }),
          { status: 400 }
        );
      }
      updateData.passwordHash = await hashPassword(password);
    }

    // 更新用户
    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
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

    logger.info('更新用户成功', {
      adminId: request.user.userId,
      updatedUserId: userId,
    });

    return NextResponse.json(
      success(user, '更新成功'),
      { status: 200 }
    );
  } catch (err) {
    logger.error('更新用户失败:', err);
    return NextResponse.json(
      error('更新用户失败', 500),
      { status: 500 }
    );
  }
}

/**
 * 删除用户
 * DELETE /api/v1/users/:id
 */
async function deleteUser(request, { params }) {
  try {
    const { id } = params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      return NextResponse.json(
        error('无效的用户ID', 400),
        { status: 400 }
      );
    }

    // 检查用户是否存在
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      return NextResponse.json(
        error('用户不存在', 404),
        { status: 404 }
      );
    }

    // 防止删除自己
    if (userId === request.user.userId) {
      return NextResponse.json(
        error('不能删除当前登录的用户', 400),
        { status: 400 }
      );
    }

    // 删除用户
    await prisma.user.delete({
      where: { id: userId },
    });

    logger.info('删除用户成功', {
      adminId: request.user.userId,
      deletedUserId: userId,
      username: existingUser.username,
    });

    return NextResponse.json(
      success(null, '删除成功'),
      { status: 200 }
    );
  } catch (err) {
    logger.error('删除用户失败:', err);
    return NextResponse.json(
      error('删除用户失败', 500),
      { status: 500 }
    );
  }
}

// 导出路由处理器
export const GET = withAuthAndPermission(PERMISSIONS.USERS_READ)(getUser);
export const PUT = withAuthAndPermission(PERMISSIONS.USERS_UPDATE)(updateUser);
export const DELETE = withAuthAndPermission(PERMISSIONS.USERS_DELETE)(deleteUser);
