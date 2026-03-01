/**
 * 远程控制服务
 * Story 3.6: 远程控制服务
 * 
 * 功能:
 * - 控制指令下发
 * - 控制状态管理
 * - 互锁逻辑处理
 * - 控制记录持久化
 */

import { prisma } from '@/lib/db/prisma';
import logger from '@/lib/utils/logger';
import { getMQTTService } from '@/lib/mqtt/service';
import { checkInterlock } from './interlock';

// 控制动作类型
export const CONTROL_ACTIONS = {
  HEATER_ON: 'heater_on',       // 启动加热器
  HEATER_OFF: 'heater_off',     // 关闭加热器
  PUMP_ON: 'pump_on',           // 启动水泵
  PUMP_OFF: 'pump_off',         // 关闭水泵
  AUTO: 'auto',                 // 切换到自动模式
  MUTE: 'mute',                 // 消音
  RESET: 'reset',               // 复位告警
};

// 控制通道状态
export const CONTROL_CHANNELS = {
  CH3: 'CH3',  // 警示灯通道
  CH4: 'CH4',  // 水泵通道
  CH5: 'CH5',  // 滑油泵通道
  CH6: 'CH6',  // 充电接触器通道
};

/**
 * 控制服务类
 */
export class ControlService {
  constructor() {
    this.controlStates = new Map(); // 设备控制状态缓存
  }

  /**
   * 发送控制指令
   * @param {string} deviceId - 设备ID
   * @param {string} action - 控制动作
   * @param {Object} params - 控制参数
   * @param {number} userId - 操作用户ID
   * @returns {Promise<Object>} 控制结果
   */
  async sendControl(deviceId, action, params = {}, userId = null) {
    try {
      // 验证设备是否存在
      const device = await prisma.device.findUnique({
        where: { deviceId },
      });

      if (!device) {
        throw new Error('设备不存在');
      }

      // 验证控制动作
      if (!Object.values(CONTROL_ACTIONS).includes(action)) {
        throw new Error('无效的控制动作');
      }

      // 获取当前控制状态
      const currentState = await this.getControlState(deviceId);

      // 互锁逻辑检查
      const lockCheck = this.checkInterlock(action, currentState);
      if (!lockCheck.allowed) {
        throw new Error(`互锁检查失败: ${lockCheck.reason}`);
      }

      // 通过 MQTT 发送控制指令
      const mqttService = getMQTTService();
      mqttService.publishCommand(deviceId, action, params);

      // 记录控制操作到数据库
      const operationLog = await prisma.operationLog.create({
        data: {
          device: { connect: { deviceId } },
          action: `CONTROL_${action.toUpperCase()}`,
          details: { action, params, result: 'SUCCESS' },
          user: userId ? { connect: { id: userId } } : undefined,
        },
      });

      // 更新控制状态缓存
      await this.updateControlState(deviceId, action, params);

      logger.info('控制指令已发送', {
        deviceId,
        action,
        userId,
        logId: operationLog.id,
      });

      return {
        success: true,
        message: '控制指令已发送',
        deviceId,
        action,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      logger.error('发送控制指令失败', {
        error: error.message,
        deviceId,
        action,
      });

      // 记录失败操作
      await prisma.operationLog.create({
        data: {
          device: { connect: { deviceId } },
          action: `CONTROL_${action.toUpperCase()}`,
          details: { action, params, error: error.message, result: 'FAILED' },
          user: userId ? { connect: { id: userId } } : undefined,
        },
      });

      throw error;
    }
  }

  /**
   * 检查互锁逻辑
   * @param {string} action - 控制动作
   * @param {Object} currentState - 当前控制状态
   * @returns {Object} 检查结果
   */
  checkInterlock(action, currentState) {
    return checkInterlock(action, currentState);
  }

  /**
   * 获取设备控制状态
   * @param {string} deviceId - 设备ID
   * @returns {Promise<Object>} 控制状态
   */
  async getControlState(deviceId) {
    try {
      // 从缓存获取
      if (this.controlStates.has(deviceId)) {
        return this.controlStates.get(deviceId);
      }

      // 从数据库获取最新的状态
      const latestStatus = await prisma.operationLog.findFirst({
        where: {
          deviceId,
          action: {
            startsWith: 'CONTROL_',
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // 返回默认状态
      const defaultState = {
        deviceId,
        heaterOn: false,
        pumpOn: false,
        ch4PumpOn: false,
        ch5OilPumpOn: false,
        ch6ChargingOn: false,
        autoMode: true,
        ch3AlarmOn: false,
        lastUpdated: new Date().toISOString(),
      };

      this.controlStates.set(deviceId, defaultState);
      return defaultState;
    } catch (error) {
      logger.error('获取控制状态失败', { error, deviceId });
      throw error;
    }
  }

  /**
   * 更新控制状态
   * @param {string} deviceId - 设备ID
   * @param {string} action - 控制动作
   * @param {Object} params - 控制参数
   */
  async updateControlState(deviceId, action, params) {
    try {
      const currentState = await this.getControlState(deviceId);
      let newState = { ...currentState };

      switch (action) {
        case CONTROL_ACTIONS.HEATER_ON:
          newState.heaterOn = true;
          newState.ch4PumpOn = true; // CH4 水泵启动
          break;
        case CONTROL_ACTIONS.HEATER_OFF:
          newState.heaterOn = false;
          newState.ch4PumpOn = false;
          break;
        case CONTROL_ACTIONS.PUMP_ON:
          newState.pumpOn = true;
          break;
        case CONTROL_ACTIONS.PUMP_OFF:
          newState.pumpOn = false;
          break;
        case CONTROL_ACTIONS.AUTO:
          newState.autoMode = true;
          break;
        case CONTROL_ACTIONS.MUTE:
          newState.ch3AlarmOn = false;
          break;
        default:
          break;
      }

      newState.lastUpdated = new Date().toISOString();
      this.controlStates.set(deviceId, newState);

      logger.debug('控制状态已更新', { deviceId, action, newState });
    } catch (error) {
      logger.error('更新控制状态失败', { error, deviceId });
    }
  }

  /**
   * 消音操作
   * @param {string} deviceId - 设备ID
   * @param {number} userId - 操作用户ID
   * @returns {Promise<Object>} 操作结果
   */
  async mute(deviceId, userId = null) {
    return this.sendControl(deviceId, CONTROL_ACTIONS.MUTE, {}, userId);
  }

  /**
   * 获取控制历史记录
   * @param {string} deviceId - 设备ID
   * @param {Object} filters - 筛选条件
   * @returns {Promise<Array>} 控制记录列表
   */
  async getControlHistory(deviceId, filters = {}) {
    try {
      const { page = 1, pageSize = 20, startDate, endDate } = filters;

      const where = {
        deviceId,
        action: {
          startsWith: 'CONTROL_',
        },
      };

      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = new Date(startDate);
        if (endDate) where.createdAt.lte = new Date(endDate);
      }

      const [logs, total] = await Promise.all([
        prisma.operationLog.findMany({
          where,
          include: {
            user: {
              select: {
                username: true,
              },
            },
          },
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: {
            createdAt: 'desc',
          },
        }),
        prisma.operationLog.count({ where }),
      ]);

      return {
        list: logs,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      };
    } catch (error) {
      logger.error('获取控制历史失败', { error, deviceId });
      throw error;
    }
  }

  /**
   * 批量发送控制指令
   * @param {Array<{deviceId: string, action: string, params: Object}>} commands - 指令列表
   * @param {number} userId - 操作用户ID
   * @returns {Promise<Array>} 执行结果
   */
  async batchControl(commands, userId = null) {
    const results = [];

    for (const cmd of commands) {
      try {
        const result = await this.sendControl(
          cmd.deviceId,
          cmd.action,
          cmd.params,
          userId
        );
        results.push({ success: true, deviceId: cmd.deviceId, result });
      } catch (error) {
        results.push({
          success: false,
          deviceId: cmd.deviceId,
          error: error.message,
        });
      }
    }

    return results;
  }
}

// 单例实例
let controlServiceInstance = null;

/**
 * 获取控制服务实例
 */
export function getControlService() {
  if (!controlServiceInstance) {
    controlServiceInstance = new ControlService();
  }
  return controlServiceInstance;
}

export default ControlService;
