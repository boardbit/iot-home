/**
 * 历史数据查询 API
 * GET /api/v1/devices/{id}/history
 * Story 3.4: 温度数据服务
 */

import { NextResponse } from 'next/server';
import { getQueryApi, bucket } from '@/lib/db/influxdb';
import logger from '@/lib/utils/logger';
import { success, error } from '@/lib/utils/response';
import { historyQuerySchema } from '@/lib/types/telemetry';

// 最大查询时间范围
const MAX_RAW_RANGE_DAYS = 30;
const MAX_AGGREGATED_RANGE_DAYS = 365;

/**
 * @swagger
 * /api/v1/devices/{id}/history:
 *   get:
 *     summary: 查询设备温度历史数据
 *     tags: [Telemetry]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: 设备ID
 *       - in: query
 *         name: start
 *         required: true
 *         schema:
 *           type: string
 *         description: 开始时间(ISO 8601或相对时间如-1h,-1d)
 *       - in: query
 *         name: end
 *         schema:
 *           type: string
 *         description: 结束时间(默认当前时间)
 *       - in: query
 *         name: group
 *         schema:
 *           type: integer
 *         description: 传感器组筛选(1-4)
 *       - in: query
 *         name: aggregation
 *         schema:
 *           type: string
 *           enum: [raw, mean, max, min]
 *         description: 聚合方式(raw为原始数据)
 *       - in: query
 *         name: interval
 *         schema:
 *           type: string
 *           enum: [1m, 5m, 1h, 1d]
 *         description: 聚合时间间隔
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 100
 *         description: 每页数量(1-1000)
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: 偏移量
 *     responses:
 *       200:
 *         description: 查询成功
 *       400:
 *         description: 参数错误
 *       500:
 *         description: 服务器错误
 */
export async function GET(
  request,
  { params }
) {
  try {
    const deviceId = params.id;
    const { searchParams } = new URL(request.url);

    // 解析查询参数
    const queryParams = {
      start: searchParams.get('start') || '-1h',
      end: searchParams.get('end') || undefined,
      group: searchParams.get('group') ? parseInt(searchParams.get('group'), 10) : undefined,
      aggregation: searchParams.get('aggregation') || 'raw',
      interval: searchParams.get('interval') || undefined,
      limit: parseInt(searchParams.get('limit') || '100', 10),
      offset: parseInt(searchParams.get('offset') || '0', 10),
    };

    // 验证参数
    const validation = historyQuerySchema.safeParse(queryParams);
    if (!validation.success) {
      return NextResponse.json(
        error(400, validation.error.errors[0]?.message || 'Invalid parameters'),
        { status: 400 }
      );
    }

    const { start, end, group, aggregation, interval, limit, offset } = validation.data;

    // 验证聚合参数
    if (aggregation !== 'raw' && !interval) {
      return NextResponse.json(
        error(400, 'interval is required when aggregation is not raw'),
        { status: 400 }
      );
    }

    // 计算时间范围
    const startTime = new Date(start);
    const endTime = end ? new Date(end) : new Date();

    if (startTime >= endTime) {
      return NextResponse.json(
        error(400, 'start time must be before end time'),
        { status: 400 }
      );
    }

    // 检查时间范围限制
    const rangeDays = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60 * 24);
    const maxRange = aggregation === 'raw' ? MAX_RAW_RANGE_DAYS : MAX_AGGREGATED_RANGE_DAYS;
    
    if (rangeDays > maxRange) {
      return NextResponse.json(
        error(400, `Time range exceeds maximum of ${maxRange} days for ${aggregation} data`),
        { status: 400 }
      );
    }

    // 构建 Flux 查询
    let fluxQuery = `
      from(bucket: "${bucket}")
        |> range(start: ${start}, stop: ${end})
        |> filter(fn: (r) => r._measurement == "temperature_data")
        |> filter(fn: (r) => r.device_id == "${deviceId}")
        |> filter(fn: (r) => r._field == "value")
    `;

    if (group) {
      fluxQuery += `|> filter(fn: (r) => r.group_id == "${group}")\n`;
    }

    // 添加聚合
    if (aggregation !== 'raw' && interval) {
      const fn = aggregation; // mean, max, min
      fluxQuery += `|> aggregateWindow(every: ${interval}, fn: ${fn}, createEmpty: false)\n`;
    }

    // 排序和分页
    fluxQuery += `
        |> sort(columns: ["_time"], desc: false)
        |> limit(n: ${limit}, offset: ${offset})
    `;

    logger.debug('查询历史数据', { deviceId, start, end, aggregation, interval });

    // 执行查询
    const queryApi = getQueryApi();
    const data = [];

    await queryApi.queryRows(fluxQuery, {
      next(row, tableMeta) {
        const record = tableMeta.toObject(row);
        data.push({
          timestamp: record._time,
          group: parseInt(record.group_id, 10),
          sensor: parseInt(record.sensor_id, 10),
          value: parseFloat(record._value),
        });
      },
      error(error) {
        logger.error('InfluxDB 历史数据查询错误', { error, deviceId });
        throw error;
      },
      complete() {
        logger.debug('InfluxDB 历史数据查询完成', { deviceId, count: data.length });
      },
    });

    // 构建响应
    const response = {
      device_id: deviceId,
      data: data.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
      pagination: {
        total: data.length, // 注意：这里应该是总记录数，需要额外的 count 查询
        limit,
        offset,
        hasMore: data.length === limit,
      },
    };

    return NextResponse.json(success(response), { status: 200 });
  } catch (error) {
    logger.error('查询历史数据失败', { error, deviceId: params.id });
    return NextResponse.json(
      error(500, 'Failed to query history data'),
      { status: 500 }
    );
  }
}
