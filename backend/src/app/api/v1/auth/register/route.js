/**
 * 用户注册 API
 * POST /api/v1/auth/register
 * Story 3.7: 用户认证与权限
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { hashPassword, checkPasswordStrength } from '@/lib/utils/password';
import { generateToken } from '@/lib/utils/jwt';
import { isValidRole, ROLES } from '@/lib/auth/rbac';
import { created, error, validationError } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { z } from 'zod';

// 注册请求体验证
const registerSchema = z.object({
  username: z.string()
    .min(3, '用户名至少3个字符')
    .max(50, '用户名最多50个字符')
    .regex(/^[a-zA-Z0-9_]+$/, '用户名只能包含字母、数字和下划线'),
  email: z.string()
    .email('请输入有效的邮箱地址')
    .max(100, '邮箱最多100个字符'),
  password: z.string()
    .min(8, '密码至少8个字符')
    .max(100, '密码最多100个字符'),
  role: z.enum(['ADMIN', 'OPERATOR', 'VIEWER']).optional().default('VIEWER'),
});

/**
 * 用户注册
 */
export async function POST(request) {
  try {
    const body = await request.json();

    // 验证请求体
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      logger.warn('注册失败: 输入验证错误', { errors });
      return NextResponse.json(
        validationError('输入数据验证失败', errors),
        { status: 400 }
      );
    }

    const { username, email, password, role } = validation.data;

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
      logger.warn('注册失败: 用户名已存在', { username });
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
      logger.warn('注册失败: 邮箱已存在', { email });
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
        enabled: true,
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

    // 生成 Token
    const token = generateToken({
      userId: user.id,
      role: user.role,
    });

    logger.info('用户注册成功', {
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    return NextResponse.json(
      created({
        user,
        token,
      }, '注册成功'),
      { status: 201 }
    );
  } catch (err) {
    logger.error('注册失败:', err);
    return NextResponse.json(
      error('注册失败，请稍后重试', 500),
      { status: 500 }
    );
  }
}
