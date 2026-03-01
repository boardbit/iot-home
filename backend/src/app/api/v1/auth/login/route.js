/**
 * 用户登录 API
 * POST /api/v1/auth/login
 * Story 3.7: 用户认证与权限
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { verifyPassword } from '@/lib/utils/password';
import { generateToken } from '@/lib/utils/jwt';
import { success, error } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { z } from 'zod';

// 登录请求体验证
const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
});

/**
 * 用户登录
 */
export async function POST(request) {
  try {
    const body = await request.json();

    // 验证请求体
    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        error('请输入用户名和密码', 400),
        { status: 400 }
      );
    }

    const { username, password } = validation.data;

    // 查找用户
    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      logger.warn('登录失败: 用户不存在', { username });
      return NextResponse.json(
        error('用户名或密码错误', 401),
        { status: 401 }
      );
    }

    // 检查用户状态
    if (!user.enabled) {
      logger.warn('登录失败: 用户已禁用', { username, userId: user.id });
      return NextResponse.json(
        error('账号已被禁用，请联系管理员', 403),
        { status: 403 }
      );
    }

    // 验证密码
    const isPasswordValid = await verifyPassword(password, user.passwordHash);

    if (!isPasswordValid) {
      logger.warn('登录失败: 密码错误', { username, userId: user.id });
      return NextResponse.json(
        error('用户名或密码错误', 401),
        { status: 401 }
      );
    }

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // 生成 Token
    const token = generateToken({
      userId: user.id,
      role: user.role,
    });

    logger.info('用户登录成功', {
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    // 返回用户信息（不包含密码）
    const userResponse = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      enabled: user.enabled,
      lastLoginAt: new Date(),
    };

    return NextResponse.json(
      success({
        token,
        user: userResponse,
      }, '登录成功'),
      { status: 200 }
    );
  } catch (err) {
    logger.error('登录失败:', err);
    return NextResponse.json(
      error('登录失败，请稍后重试', 500),
      { status: 500 }
    );
  }
}
