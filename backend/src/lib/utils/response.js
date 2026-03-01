/**
 * API 响应格式化工具
 * 统一所有 API 的响应格式
 */

/**
 * 成功响应
 */
export function success(data, message = 'Success') {
  return {
    code: 200,
    message,
    data,
    timestamp: Date.now(),
  };
}

/**
 * 创建成功响应 (201)
 */
export function created(data, message = 'Created successfully') {
  return {
    code: 201,
    message,
    data,
    timestamp: Date.now(),
  };
}

/**
 * 错误响应
 */
export function error(message, code = 500, data = null) {
  return {
    code,
    message,
    data,
    timestamp: Date.now(),
  };
}

/**
 * 分页响应
 */
export function paginated(
  list,
  total,
  page,
  pageSize
) {
  const totalPages = Math.ceil(total / pageSize);

  return {
    code: 200,
    message: 'Success',
    data: {
      list,
      total,
      page,
      pageSize,
      totalPages,
    },
    timestamp: Date.now(),
  };
}

/**
 * 验证错误响应
 */
export function validationError(message, errors) {
  return {
    code: 400,
    message,
    data: { errors },
    timestamp: Date.now(),
  };
}
