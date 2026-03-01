import { NextResponse } from 'next/server';
import { AppError } from '@/lib/utils/errors';
import { error } from '@/lib/utils/response';
import logger from '@/lib/utils/logger';

/**
 * 全局错误处理函数
 * 用于处理 API 路由中的错误
 */
export function handleError(err) {
  // 记录错误日志
  logger.error('API Error:', {
    message: err.message,
    stack: err.stack,
    name: err.name,
  });

  // 处理已知的 AppError
  if (err instanceof AppError) {
    return NextResponse.json(error(err.message, err.statusCode, err.code), {
      status: err.statusCode,
    });
  }

  // 处理其他错误
  // 在生产环境隐藏详细错误信息
  const isDev = process.env.NODE_ENV === 'development';
  const message = isDev ? err.message : 'Internal server error';

  return NextResponse.json(error(message, 500), { status: 500 });
}

/**
 * 包装 API 路由处理器的错误处理装饰器
 */
export function withErrorHandler(handler) {
  return (async (...args) => {
    try {
      return await handler(...args);
    } catch (err) {
      return handleError(err);
    }
  });
}
