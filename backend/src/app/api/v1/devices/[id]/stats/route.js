/**
 * 温度统计 API
 * GET /api/v1/devices/{id}/stats
 * Story 3.4: 温度数据服务
 */

import { NextResponse } from 'next/server';
import { getQueryApi, bucket } from '@/lib/db/influxdb';
import logger from '@/lib/utils/logger';
import { success, error } from '@/lib/utils/response';
import { statsQuerySchema } from '@/lib/types/telemetry';

/**
 * @swagger
 * /api/v1/devices/{id}/stats:
 *   get:
 *     summary: 查询设备温度统计数据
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
 *         description: 开始时间(ISO 8601或相对时间)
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
 *     responses:
 *       200:
 *         description: 查询成功
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: integer
 *                 data:
 *                   type: object
 *                   properties:
 *                     device_id:
 *                       type: string
 *                     period:
 *                       type: object
 *                       properties:
 *                         start:
 *                           type: string
 *                         end:
 *                           type: string
 *                     stats:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           group:
 *                             type: integer
 *                           sensor:
 *                             type: integer
 *                           max:
 *                             type: number
 *                           min:
 *                             type: number
 *                           mean:
 *                             type: number
 *                           stddev:
 *                             type: number
 *                           change_rate:
 *                             type: number
 *                     overall:
 *                       type: object
 *                       properties:
 *                         max:
 *                           type: number
 *                         min:
 *                           type: number
 *                         mean:
 *                           type: number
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
      start: searchParams.get('start') || '-1d',
      end: searchParams.get('end') || undefined,
      group: searchParams.get('group') ? parseInt(searchParams.get('group'), 10) : undefined,
    };

    // 验证参数
    const validation = statsQuerySchema.safeParse(queryParams);
    if (!validation.success) {
      return NextResponse.json(
        error(400, validation.error.errors[0]?.message || 'Invalid parameters'),
        { status: 400 }
      );
    }

    const { start, end, group } = validation.data;

    // 计算时间范围
    const startTime = new Date(start);
    const endTime = end ? new Date(end) : new Date();
    const hoursDiff = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

    if (startTime >= endTime) {
      return NextResponse.json(
        error(400, 'start time must be before end time'),
        { status: 400 }
      );
    }

    // 构建基础查询
    let baseQuery = `
      from(bucket: "${bucket}")
        |> range(start: ${start}, stop: ${end})
        |> filter(fn: (r) => r._measurement == "temperature_data")
        |> filter(fn: (r) => r.device_id == "${deviceId}")
        |> filter(fn: (r) => r._field == "value")
    `;

    if (group) {
      baseQuery += `|> filter(fn: (r) => r.group_id == "${group}")\n`;
    }

    // 构建统计查询
    const fluxQuery = `
      ${baseQuery}
        |> group(columns: ["group_id", "sensor_id"])

      // 计算统计指标
      max_data = ${baseQuery}
        |> max(column: "_value")
        |> set(key: "_field", value: "max")

      min_data = ${baseQuery}
        |> min(column: "_value")
        |> set(key: "_field", value: "min")

      mean_data = ${baseQuery}
        |> mean(column: "_value")
        |> set(key: "_field", value: "mean")

      stddev_data = ${baseQuery}
        |> stddev(column: "_value")
        |> set(key: "_field", value: "stddev")

      // 计算首条和末条数据用于变化率
      first_data = ${baseQuery}
        |> first(column: "_value")
        |> set(key: "_field", value: "first")

      last_data = ${baseQuery}
        |> last(column: "_value")
        |> set(key: "_field", value: "last")

      // 合并所有统计结果
      union(tables: [max_data, min_data, mean_data, stddev_data, first_data, last_data])
        |> pivot(rowKey:["group_id", "sensor_id"], columnKey: ["_field"], valueColumn: "_value")
        |> yield(name: "stats")
    `;

    logger.debug('查询统计数据', { deviceId, start, end, group });

    // 执行查询
    const queryApi = getQueryApi();
    const sensorStats = [];
    const allValues = [];

    await queryApi.queryRows(fluxQuery, {
      next(row, tableMeta) {
        const data = tableMeta.toObject(row);
        const groupId = parseInt(data.group_id, 10);
        const sensorId = parseInt(data.sensor_id, 10);
        const max = parseFloat(data.max) || 0;
        const min = parseFloat(data.min) || 0;
        const mean = parseFloat(data.mean) || 0;
        const stddev = parseFloat(data.stddev) || 0;
        const first = parseFloat(data.first) || 0;
        const last = parseFloat(data.last) || 0;

        // 计算温度变化率 (°C/hour)
        const change_rate = hoursDiff > 0 ? (last - first) / hoursDiff : 0;

        sensorStats.push({
          group: groupId,
          sensor: sensorId,
          max,
          min,
          mean,
          stddev,
          change_rate,
        });

        allValues.push(max, min);
      },
      error(error) {
        logger.error('InfluxDB 统计查询错误', { error, deviceId });
        throw error;
      },
      complete() {
        logger.debug('InfluxDB 统计查询完成', { deviceId, count: sensorStats.length });
      },
    });

    // 计算整体统计
    const overall = allValues.length > 0
      ? {
          max: Math.max(...allValues),
          min: Math.min(...allValues),
          mean: allValues.reduce((a, b) => a + b, 0) / allValues.length,
        }
      : { max: 0, min: 0, mean: 0 };

    // 构建响应
    const response = {
      device_id: deviceId,
      period: {
        start: startTime.toISOString(),
        end: endTime.toISOString(),
      },
      stats: sensorStats.sort((a, b) => {
        if (a.group !== b.group) return a.group - b.group;
        return a.sensor - b.sensor;
      }),
      overall,
    };

    return NextResponse.json(success(response), { status: 200 });
  } catch (error) {
    logger.error('查询统计数据失败', { error, deviceId: params.id });
    return NextResponse.json(
      error(500, 'Failed to query statistics'),
      { status: 500 }
    );
  }
}
