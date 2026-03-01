/**
 * 认证和授权中间件
 * Story 3.7: 用户认证与权限
 */

import { NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/utils/jwt';
import logger from '@/lib/utils/logger';

/**
 * 认证错误响应
 */
function authError(message = 'Unauthorized', code = 401) {
  return NextResponse.json(
    { code, message, data: null, timestamp: Date.now() },
    { status: code }
  );
}

/**
 * 认证中间件 - 验证用户是否登录
 * @param {Function} handler - 路由处理函数
 * @returns {Function} 包装后的处理函数
 */
export function withAuth(handler) {
  return async function (request, context) {
    try {
      // 提取 Token
      const authHeader = request.headers.get('authorization');
      const token = extractTokenFromHeader(authHeader);

      if (!token) {
        logger.warn('Authentication failed: No token provided', {
          path: request.url,
          ip: request.ip || request.headers.get('x-forwarded-for'),
        });
        return authError('请先登录', 401);
      }

      // 验证 Token
      const payload = verifyToken(token);
      if (!payload) {
        logger.warn('Authentication failed: Invalid or expired token', {
          path: request.url,
        });
        return authError('登录已过期，请重新登录', 401);
      }

      // 将用户信息附加到请求
      request.user = {
        userId: payload.userId,
        role: payload.role,
      };

      // 调用原处理函数
      return handler(request, context);
    } catch (error) {
      logger.error('Authentication middleware error:', error);
      return authError('认证失败', 500);
    }
  };
}

/**
 * 可选认证中间件 - 不强制要求登录，但会解析用户信息
 * @param {Function} handler - 路由处理函数
 * @returns {Function} 包装后的处理函数
 */
export function withOptionalAuth(handler) {
  return async function (request, context) {
    try {
      const authHeader = request.headers.get('authorization');
      const token = extractTokenFromHeader(authHeader);

      if (token) {
        const payload = verifyToken(token);
        if (payload) {
          request.user = {
            userId: payload.userId,
            role: payload.role,
          };
        }
      }

      return handler(request, context);
    } catch (error) {
      logger.error('Optional auth middleware error:', error);
      return handler(request, context);
    }
  };
}

/**
 * 权限检查中间件 - 验证用户角色
 * @param {string[]} allowedRoles - 允许的角色列表
 * @returns {Function} 中间件函数
 */
export function requireRoles(allowedRoles) {
  return function (handler) {
    return async function (request, context) {
      try {
        // 先进行认证
        const authHeader = request.headers.get('authorization');
        const token = extractTokenFromHeader(authHeader);

        if (!token) {
          return authError('请先登录', 401);
        }

        const payload = verifyToken(token);
        if (!payload) {
          return authError('登录已过期，请重新登录', 401);
        }

        // 检查角色权限
        if (!allowedRoles.includes(payload.role)) {
          logger.warn('Authorization failed: Insufficient permissions', {
            userId: payload.userId,
            role: payload.role,
            required: allowedRoles,
            path: request.url,
          });
          return authError('权限不足，无法访问此资源', 403);
        }

        // 附加用户信息
        request.user = {
          userId: payload.userId,
          role: payload.role,
        };

        return handler(request, context);
      } catch (error) {
        logger.error('Authorization middleware error:', error);
        return authError('权限检查失败', 500);
      }
    };
  };
}

// 预定义的权限组合
export const requireAdmin = requireRoles(['ADMIN']);
export const requireAdminOrOperator = requireRoles(['ADMIN', 'OPERATOR']);
export const requireAnyRole = requireRoles(['ADMIN', 'OPERATOR', 'VIEWER']);
