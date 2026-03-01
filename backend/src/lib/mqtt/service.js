/**
 * MQTT 消息处理服务
 * Story 3.5: MQTT消息处理服务
 * 
 * 功能:
 * - MQTT客户端连接和订阅
 * - 设备数据解析和存储
 * - 告警规则引擎触发
 */

import mqtt from 'mqtt';
import logger from '@/lib/utils/logger';
import { getWriteApi, bucket } from '@/lib/db/influxdb';
import { Point } from '@influxdata/influxdb-client';
import { prisma } from '@/lib/db/prisma';
import { RuleEngine } from './rule-engine';

// MQTT配置
const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
const MQTT_CLIENT_ID = process.env.MQTT_CLIENT_ID || `backend-server-${Date.now()}`;
const MQTT_USERNAME = process.env.MQTT_USERNAME;
const MQTT_PASSWORD = process.env.MQTT_PASSWORD;

/**
 * MQTT 服务类
 */
export class MQTTService {
  constructor() {
    this.client = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectPeriod = 3000; // 3秒
    this.isConnected = false;
    this.ruleEngine = new RuleEngine();
  }

  /**
   * 连接到 MQTT Broker
   */
  connect() {
    const options = {
      clientId: MQTT_CLIENT_ID,
      protocolVersion: 5,
      clean: true,
      reconnectPeriod: this.reconnectPeriod,
      connectTimeout: 30000, // 30秒
      rejectUnauthorized: false,
    };

    if (MQTT_USERNAME && MQTT_PASSWORD) {
      options.username = MQTT_USERNAME;
      options.password = MQTT_PASSWORD;
    }

    logger.info('正在连接 MQTT Broker...', { broker: MQTT_BROKER_URL, clientId: MQTT_CLIENT_ID });

    this.client = mqtt.connect(MQTT_BROKER_URL, options);

    // 连接成功
    this.client.on('connect', () => {
      logger.info('MQTT 连接成功');
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.subscribe();
    });

    // 连接错误
    this.client.on('error', (err) => {
      logger.error('MQTT 连接错误', { error: err.message });
    });

    // 断开连接
    this.client.on('disconnect', () => {
      logger.warn('MQTT 断开连接');
      this.isConnected = false;
    });

    // 重连
    this.client.on('reconnect', () => {
      this.reconnectAttempts++;
      logger.info(`MQTT 正在重连... (尝试 ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        logger.error('MQTT 重连次数达到上限，停止重连');
        this.client?.end();
      }
    });

    // 接收消息
    this.client.on('message', (topic, message, packet) => {
      this.handleMessage(topic, message, packet);
    });

    // 关闭
    this.client.on('close', () => {
      logger.info('MQTT 连接已关闭');
      this.isConnected = false;
    });
  }

  /**
   * 订阅设备 Topic
   */
  subscribe() {
    if (!this.client) return;

    const topics = [
      'iot/thermo/+/telemetry',
      'iot/thermo/+/status',
      'iot/thermo/+/alarm',
    ];

    topics.forEach((topic) => {
      this.client.subscribe(topic, { qos: 1 }, (err) => {
        if (err) {
          logger.error(`订阅 Topic 失败: ${topic}`, { error: err.message });
        } else {
          logger.info(`已订阅 Topic: ${topic}`);
        }
      });
    });
  }

  /**
   * 处理 MQTT 消息
   */
  async handleMessage(topic, message, packet) {
    try {
      // 解析 Topic
      const topicParts = topic.split('/');
      if (topicParts.length < 4 || topicParts[0] !== 'iot' || topicParts[1] !== 'thermo') {
        logger.warn('收到未知的 Topic 格式', { topic });
        return;
      }

      const deviceId = topicParts[2];
      const messageType = topicParts[3]; // telemetry, status, alarm

      // 解析 JSON 数据
      let data;
      try {
        data = JSON.parse(message.toString());
      } catch (parseError) {
        logger.error('消息 JSON 解析失败', { topic, error: parseError, message: message.toString() });
        return;
      }

      logger.debug('收到 MQTT 消息', { topic, deviceId, messageType });

      // 根据消息类型处理
      switch (messageType) {
        case 'telemetry':
          await this.handleTelemetry(deviceId, data);
          break;
        case 'status':
          await this.handleStatus(deviceId, data);
          break;
        case 'alarm':
          await this.handleAlarm(deviceId, data);
          break;
        default:
          logger.warn('未知的消息类型', { topic, messageType });
      }
    } catch (error) {
      logger.error('处理 MQTT 消息失败', { error, topic });
    }
  }

  /**
   * 处理遥测数据
   */
  async handleTelemetry(deviceId, data) {
    try {
      // 验证数据格式
      if (!this.validateTelemetryData(data)) {
        logger.warn('遥测数据格式无效', { deviceId, data });
        return;
      }

      // 更新设备最后活跃时间
      await this.updateDeviceLastSeen(deviceId);

      // 写入 InfluxDB
      await this.writeToInfluxDB(deviceId, data);

      // 执行告警规则引擎
      await this.ruleEngine.evaluate(deviceId, data);

      logger.debug('遥测数据处理完成', { deviceId, sensorCount: data.sensors?.length });
    } catch (error) {
      logger.error('处理遥测数据失败', { error, deviceId });
    }
  }

  /**
   * 处理状态数据
   */
  async handleStatus(deviceId, data) {
    try {
      // 验证状态数据
      if (!data || typeof data !== 'object') {
        logger.warn('状态数据格式无效', { deviceId, data });
        return;
      }

      // 更新设备状态到 InfluxDB
      const writeApi = getWriteApi();
      const point = new Point('device_status')
        .tag('device_id', deviceId)
        .booleanField('online', data.online !== false)
        .stringField('status', data.status || 'unknown')
        .timestamp(new Date());

      if (data.heater_on !== undefined) {
        point.booleanField('heater_on', data.heater_on);
      }
      if (data.pump_on !== undefined) {
        point.booleanField('pump_on', data.pump_on);
      }

      writeApi.writePoint(point);

      logger.debug('设备状态已更新', { deviceId, status: data.status });
    } catch (error) {
      logger.error('处理状态数据失败', { error, deviceId });
    }
  }

  /**
   * 处理告警数据
   */
  async handleAlarm(deviceId, data) {
    try {
      // 验证告警数据
      if (!data || !data.type || !data.level) {
        logger.warn('告警数据格式无效', { deviceId, data });
        return;
      }

      // 写入 PostgreSQL alarms 表
      await prisma.alarm.create({
        data: {
          deviceId,
          type: data.type,
          level: data.level,
          message: data.message || `${data.type} alarm triggered`,
          tempValue: data.temp_value || null,
          thresholdValue: data.threshold_value || null,
          acknowledged: false,
        },
      });

      logger.warn('收到设备告警', { deviceId, type: data.type, level: data.level });
    } catch (error) {
      logger.error('处理告警数据失败', { error, deviceId });
    }
  }

  /**
   * 验证遥测数据格式
   */
  validateTelemetryData(data) {
    if (!data || typeof data !== 'object') return false;
    if (!data.device_id || typeof data.device_id !== 'string') return false;
    if (!data.timestamp || typeof data.timestamp !== 'number') return false;
    if (!Array.isArray(data.sensors) || data.sensors.length === 0) return false;

    // 验证传感器数据
    for (const sensor of data.sensors) {
      if (typeof sensor.group !== 'number' || sensor.group < 1 || sensor.group > 4) return false;
      if (typeof sensor.node !== 'number' || sensor.node < 1 || sensor.node > 4) return false;
      if (typeof sensor.temp !== 'number') return false;
    }

    return true;
  }

  /**
   * 更新设备最后活跃时间
   */
  async updateDeviceLastSeen(deviceId) {
    try {
      await prisma.device.updateMany({
        where: { deviceId },
        data: { lastSeen: new Date() },
      });
    } catch (error) {
      logger.error('更新设备最后活跃时间失败', { error, deviceId });
    }
  }

  /**
   * 写入 InfluxDB
   */
  async writeToInfluxDB(deviceId, data) {
    try {
      const writeApi = getWriteApi();
      const timestamp = new Date(data.timestamp * 1000); // 假设 timestamp 是秒

      // 写入温度数据
      for (const sensor of data.sensors) {
        const point = new Point('temperature_data')
          .tag('device_id', deviceId)
          .tag('group_id', sensor.group.toString())
          .tag('sensor_id', sensor.node.toString())
          .floatField('value', sensor.temp)
          .timestamp(timestamp);

        if (sensor.battery !== undefined) {
          point.intField('battery', sensor.battery);
        }

        writeApi.writePoint(point);
      }

      // 写入控制状态
      if (data.heater_status !== undefined || data.pump_status !== undefined) {
        const statusPoint = new Point('control_status')
          .tag('device_id', deviceId)
          .booleanField('heater_on', data.heater_status === 'on')
          .booleanField('pump_on', data.pump_status === 'on')
          .timestamp(timestamp);

        writeApi.writePoint(statusPoint);
      }

      logger.debug('数据已写入 InfluxDB', { deviceId, sensorCount: data.sensors.length });
    } catch (error) {
      logger.error('写入 InfluxDB 失败', { error, deviceId });
      throw error;
    }
  }

  /**
   * 发布命令到设备
   */
  publishCommand(deviceId, command, params) {
    if (!this.client || !this.isConnected) {
      logger.error('MQTT 未连接，无法发送命令');
      return;
    }

    const topic = `iot/thermo/${deviceId}/command`;
    const message = JSON.stringify({
      command,
      params,
      timestamp: Date.now(),
    });

    this.client.publish(topic, message, { qos: 1 }, (err) => {
      if (err) {
        logger.error(`发送命令失败: ${topic}`, { error: err.message });
      } else {
        logger.info(`命令已发送: ${topic}`, { command });
      }
    });
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus() {
    return {
      connected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts,
    };
  }

  /**
   * 断开连接
   */
  disconnect() {
    if (this.client) {
      this.client.end();
      this.client = null;
      this.isConnected = false;
      logger.info('MQTT 服务已断开');
    }
  }
}

// 单例实例
let mqttServiceInstance = null;

/**
 * 获取 MQTT 服务实例
 */
export function getMQTTService() {
  if (!mqttServiceInstance) {
    mqttServiceInstance = new MQTTService();
  }
  return mqttServiceInstance;
}

export default MQTTService;
