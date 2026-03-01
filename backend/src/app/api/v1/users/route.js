/**
 * 用户列表 API
 * GET    /api/v1/users - 获取用户列表
 * POST   /api/v1/users - 创建用户（管理员）
 * Story 3.7: 用户认证与权限
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { success, error, paginated, validationError } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { withAuthAndPermission, withAuth } from '@/lib/middleware/auth';
import { PERMISSIONS } from '@/lib/auth/rbac';
import { hashPassword, checkPasswordStrength } from '@/lib/utils/password';
import { z } from 'zod';

// 创建用户验证
const createUserSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email().max(100),
  password: z.string().min(8).max(100),
  role: z.enum(['ADMIN', 'OPERATOR', 'VIEWER']),
  enabled: z.boolean().optional().default(true),
});

/**
 * 获取用户列表
 * GET /api/v1/users?page=1&pageSize=10&search=
 */
async function getUsers(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const pageSize = parseInt(searchParams.get('pageSize')) || 10;
    const search = searchParams.get('search') || '';
    const role = searchParams.get('role');

    // 构建查询条件
    const where = {};
    
    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    
    if (role) {
      where.role = role;
    }

    // 查询总数
    const total = await prisma.user.count({ where });

    // 查询用户列表
    const users = await prisma.user.findMany({
      where,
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
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(
      paginated(users, total, page, pageSize),
      { status: 200 }
    );
  } catch (err) {
    logger.error('获取用户列表失败:', err);
    return NextResponse.json(
      error('获取用户列表失败', 500),
      { status: 500 }
    );
  }
}

/**
 * 创建用户（管理员功能）
 * POST /api/v1/users
 */
async function createUser(request) {
  try {
    const body = await request.json();

    // 验证请求体
    const validation = createUserSchema.safeParse(body);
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

    const { username, email, password, role, enabled } = validation.data;

    // 检查密码强度
    const passwordCheck = checkPasswordStrength(password);
    if (!passwordCheck.isValid) {
      return NextResponse.json(
        validationError('密码不符合安全要求', {
          password: passwordCheck.errors,
        }),
        { status: 400 }
      );
    }

    // 检查用户名是否已存在
    const existingUsername = await prisma.user.findUnique({
      where: { username },
    });
    if (existingUsername) {
      return NextResponse.json(
        error('用户名已被使用', 409),
        { status: 409 }
      );
    }

    // 检查邮箱是否已存在
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    });
    if (existingEmail) {
      return NextResponse.json(
        error('邮箱已被注册', 409),
        { status: 409 }
      );
    }

    // 加密密码
    const passwordHash = await hashPassword(password);

    // 创建用户
    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        role,
        enabled,
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        enabled: true,
        createdAt: true,
      },
    });

    logger.info('管理员创建用户成功', {
      adminId: request.user.userId,
      createdUserId: user.id,
      username: user.username,
    });

    return NextResponse.json(
      success(user, '创建成功'),
      { status: 201 }
    );
  } catch (err) {
    logger.error('创建用户失败:', err);
    return NextResponse.json(
      error('创建用户失败', 500),
      { status: 500 }
    );
  }
}

// 导出路由处理器
export const GET = withAuthAndPermission(PERMISSIONS.USERS_READ)(getUsers);
export const POST = withAuthAndPermission(PERMISSIONS.USERS_CREATE)(createUser);
