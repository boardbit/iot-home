/**
 * 用户登出 API
 * POST /api/v1/auth/logout
 * Story 3.7: 用户认证与权限
 */

import { NextResponse } from 'next/server';
import { success } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';
import { withAuth } from '@/lib/middleware/auth';

/**
 * 用户登出
 * 注意：由于 JWT 是无状态的，服务器端无法真正"销毁" Token
 * 客户端需要删除本地存储的 Token
 * 服务器端可以记录登出时间用于审计
 */
async function logout(request) {
  try {
    const { userId, role } = request.user;

    // 这里可以：
    // 1. 将 Token 加入黑名单（需要 Redis 等存储）
    // 2. 记录登出日志
    // 3. 更新用户的最后登出时间

    logger.info('用户登出', { userId, role });

    return NextResponse.json(
      success(null, '登出成功'),
      { status: 200 }
    );
  } catch (err) {
    logger.error('登出失败:', err);
    return NextResponse.json(
      success(null, '登出成功'),
      { status: 200 }
    );
  }
}

// 使用认证中间件包装
export const POST = withAuth(logout);
