/**
 * 温度遥测数据类型定义
 * Story 3.4: 温度数据服务
 */

import { z } from 'zod';

// ============ 验证 Schema ============

/**
 * 传感器读数验证 Schema
 */
export const sensorReadingSchema = z.object({
  group: z.number().int().min(1).max(4),
  node: z.number().int().min(1).max(4),
  temp: z.number().min(-40).max(85),
  battery: z.number().int().min(0).max(100).optional(),
});

/**
 * 遥测数据验证 Schema
 */
export const telemetryDataSchema = z.object({
  device_id: z.string().min(1).max(32),
  timestamp: z.number().int(),
  sensors: z.array(sensorReadingSchema).min(1).max(16),
});

/**
 * 历史数据查询参数验证 Schema
 */
export const historyQuerySchema = z.object({
  start: z.string().datetime().or(z.string().regex(/^-\d+[smhd]$/)),
  end: z.string().datetime().optional(),
  group: z.coerce.number().int().min(1).max(4).optional(),
  aggregation: z.enum(['raw', 'mean', 'max', 'min']).default('raw'),
  interval: z.enum(['1m', '5m', '1h', '1d']).optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

/**
 * 统计查询参数验证 Schema
 */
export const statsQuerySchema = z.object({
  start: z.string().datetime().or(z.string().regex(/^-\d+[smhd]$/)),
  end: z.string().datetime().optional(),
  group: z.coerce.number().int().min(1).max(4).optional(),
});

// ============ 辅助函数 ============

/**
 * 验证遥测数据
 */
export function validateTelemetry(data) {
  const result = telemetryDataSchema.safeParse(data);
  if (result.success) {
    // 额外验证：时间戳不能是未来时间
    const now = Date.now();
    const oneHourLater = now + 60 * 60 * 1000;
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
    
    if (result.data.timestamp > oneHourLater) {
      return { success: false, error: 'Timestamp cannot be more than 1 hour in the future' };
    }
    if (result.data.timestamp < sevenDaysAgo) {
      return { success: false, error: 'Timestamp cannot be more than 7 days in the past' };
    }
    return { success: true };
  }
  return { success: false, error: result.error.errors[0]?.message || 'Validation failed' };
}
