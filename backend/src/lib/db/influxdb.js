import { InfluxDB, Point } from '@influxdata/influxdb-client';
import logger from '@/lib/utils/logger';

const url = process.env.INFLUX_URL || 'http://localhost:8086';
const token = process.env.INFLUX_TOKEN || '';
const org = process.env.INFLUX_ORG || 'iot-home';
export const bucket = process.env.INFLUX_BUCKET || 'temperature_data';

// 创建 InfluxDB 客户端
export const influxDB = new InfluxDB({ url, token });

// 写入 API (全局单例,复用连接)
let writeApi = null;

export function getWriteApi() {
  if (!writeApi) {
    writeApi = influxDB.getWriteApi(org, bucket, 'ns', {
      batchSize: 100, // 批量写入100条
      flushInterval: 1000, // 每秒flush一次
      maxRetries: 3, // 失败重试3次
      maxRetryDelay: 5000, // 最大重试延迟5秒
    });

    // 错误处理
    writeApi.useDefaultTags({ source: 'backend' });

    // 监听写入错误
    writeApi.onWriteError = (error) => {
      logger.error('InfluxDB 写入错误', { error });
    };
  }
  return writeApi;
}

// 查询 API
export function getQueryApi() {
  return influxDB.getQueryApi(org);
}

// 写入温度数据
export async function writeTemperature(
  deviceId,
  groupId,
  sensorId,
  temperature,
  battery,
  rssi
) {
  const writeApi = getWriteApi();

  const point = new Point('temperature_readings')
    .tag('device_id', deviceId)
    .tag('group_id', groupId.toString())
    .tag('sensor_id', sensorId.toString())
    .floatField('temperature', temperature);

  if (battery !== undefined) {
    point.intField('battery', battery);
  }
  if (rssi !== undefined) {
    point.intField('rssi', rssi);
  }

  writeApi.writePoint(point);
  logger.debug('写入温度数据', {
    deviceId,
    groupId,
    sensorId,
    temperature,
  });
}

// 写入控制事件
export async function writeControlEvent(
  deviceId,
  channel,
  eventType,
  status,
  triggerTemp,
  duration
) {
  const writeApi = getWriteApi();

  const point = new Point('control_events')
    .tag('device_id', deviceId)
    .tag('channel', channel)
    .tag('event_type', eventType)
    .booleanField('status', status);

  if (triggerTemp !== undefined) {
    point.floatField('trigger_temp', triggerTemp);
  }
  if (duration !== undefined) {
    point.intField('duration', duration);
  }

  writeApi.writePoint(point);
  logger.debug('写入控制事件', { deviceId, channel, eventType, status });
}

// 写入系统指标
export async function writeSystemMetric(
  deviceId,
  metricType,
  value,
  unit
) {
  const writeApi = getWriteApi();

  const point = new Point('system_metrics')
    .tag('device_id', deviceId)
    .tag('metric_type', metricType)
    .floatField('value', value)
    .stringField('unit', unit);

  writeApi.writePoint(point);
}

// 手动 flush (确保数据写入)
export async function flushInfluxDB() {
  if (writeApi) {
    await writeApi.flush();
    logger.debug('InfluxDB 数据已 flush');
  }
}

// 查询最新温度数据
export async function queryLatestTemperature(
  deviceId,
  groupId,
  sensorId
) {
  const queryApi = getQueryApi();

  let fluxQuery = `
    from(bucket: "${bucket}")
      |> range(start: -1h)
      |> filter(fn: (r) => r["_measurement"] == "temperature_readings")
      |> filter(fn: (r) => r["device_id"] == "${deviceId}")
      |> filter(fn: (r) => r["_field"] == "temperature")
  `;

  if (groupId !== undefined) {
    fluxQuery += `|> filter(fn: (r) => r["group_id"] == "${groupId}")\n`;
  }
  if (sensorId !== undefined) {
    fluxQuery += `|> filter(fn: (r) => r["sensor_id"] == "${sensorId}")\n`;
  }

  fluxQuery += `|> last()`;

  const result = [];
  await queryApi.queryRows(fluxQuery, {
    next(row, tableMeta) {
      const o = tableMeta.toObject(row);
      result.push(o);
    },
    error(error) {
      logger.error('InfluxDB 查询错误', { error });
      throw error;
    },
    complete() {
      logger.debug('InfluxDB 查询完成', { count: result.length });
    },
  });

  return result;
}

// 查询温度历史数据
export async function queryTemperatureHistory(
  deviceId,
  groupId,
  sensorId,
  start,
  stop,
  aggregateWindow
) {
  const queryApi = getQueryApi();

  let fluxQuery = `
    from(bucket: "${bucket}")
      |> range(start: ${start}${stop ? `, stop: ${stop}` : ''})
      |> filter(fn: (r) => r["_measurement"] == "temperature_readings")
      |> filter(fn: (r) => r["device_id"] == "${deviceId}")
      |> filter(fn: (r) => r["group_id"] == "${groupId}")
      |> filter(fn: (r) => r["sensor_id"] == "${sensorId}")
      |> filter(fn: (r) => r["_field"] == "temperature")
  `;

  if (aggregateWindow) {
    fluxQuery += `|> aggregateWindow(every: ${aggregateWindow}, fn: mean, createEmpty: false)`;
  }

  fluxQuery += `|> yield(name: "results")`;

  const result = [];
  await queryApi.queryRows(fluxQuery, {
    next(row, tableMeta) {
      const o = tableMeta.toObject(row);
      result.push(o);
    },
    error(error) {
      logger.error('InfluxDB 历史数据查询错误', { error });
      throw error;
    },
    complete() {
      logger.debug('InfluxDB 历史数据查询完成', { count: result.length });
    },
  });

  return result;
}

// 健康检查
export async function checkInfluxDBHealth() {
  try {
    const health = await influxDB.getHealth();
    return health.status === 'pass';
  } catch (error) {
    logger.error('InfluxDB 健康检查失败', { error });
    return false;
  }
}

// 优雅关闭
export async function closeInfluxDB() {
  if (writeApi) {
    await writeApi.close();
    writeApi = null;
    logger.info('InfluxDB Client 已关闭');
  }
}

process.on('beforeExit', async () => {
  await closeInfluxDB();
});

export default influxDB;
