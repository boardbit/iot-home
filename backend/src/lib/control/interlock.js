/**
 * 互锁逻辑模块
 * Story 3.6: 远程控制服务
 * 
 * 控制逻辑互锁规则:
 * - CH4 (水泵): 绝对低温时启动 (22℃启动/60℃停止)
 * - CH5 (滑油泵): 必须在 CH4 启动后工作 (35/45/55℃各2分钟)
 * - CH6 (充电): 必须在 CH4 和 CH5 都不工作时才允许
 */

import logger from '@/lib/utils/logger';

// 互锁规则定义
const INTERLOCK_RULES = {
  // 充电互锁: CH6 必须在 CH4 和 CH5 都不工作时才允许
  charging_on: {
    check: (state) => {
      if (state.ch4PumpOn === true) {
        return { allowed: false, reason: '水泵(CH4)运行中，不能启动充电' };
      }
      if (state.ch5OilPumpOn === true) {
        return { allowed: false, reason: '滑油泵(CH5)运行中，不能启动充电' };
      }
      return { allowed: true };
    },
  },

  // 加热器互锁: 充电中不能启动加热器
  heater_on: {
    check: (state) => {
      if (state.ch6ChargingOn === true) {
        return { allowed: false, reason: '充电中(CH6)，不能启动加热器' };
      }
      return { allowed: true };
    },
  },

  // 滑油泵互锁: CH5 必须在 CH4 启动后才能工作
  oil_pump_on: {
    check: (state) => {
      if (state.ch4PumpOn !== true) {
        return { allowed: false, reason: '水泵(CH4)未启动，不能启动滑油泵(CH5)' };
      }
      return { allowed: true };
    },
  },

  // 自动模式: 无条件允许
  auto: {
    check: () => ({ allowed: true }),
  },

  // 消音: 无条件允许
  mute: {
    check: () => ({ allowed: true }),
  },

  // 复位: 无条件允许
  reset: {
    check: () => ({ allowed: true }),
  },

  // 停止操作: 通常允许，但可能有依赖检查
  heater_off: {
    check: () => ({ allowed: true }),
  },

  pump_off: {
    check: () => ({ allowed: true }),
  },

  oil_pump_off: {
    check: () => ({ allowed: true }),
  },

  charging_off: {
    check: () => ({ allowed: true }),
  },
};

/**
 * 检查互锁逻辑
 * @param {string} action - 控制动作
 * @param {Object} currentState - 当前控制状态
 * @returns {Object} 检查结果 { allowed: boolean, reason?: string }
 */
export function checkInterlock(action, currentState) {
  try {
    const state = currentState || {};
    
    // 查找对应的互锁规则
    const rule = INTERLOCK_RULES[action];
    
    if (!rule) {
      // 没有定义规则，默认允许
      logger.warn(`未找到互锁规则: ${action}，默认允许`);
      return { allowed: true };
    }

    // 执行互锁检查
    const result = rule.check(state);
    
    if (!result.allowed) {
      logger.info(`互锁检查阻止操作: ${action}, 原因: ${result.reason}`, {
        action,
        state,
      });
    }

    return result;
  } catch (error) {
    logger.error('互锁检查失败', { error, action });
    // 出错时默认阻止，确保安全
    return { allowed: false, reason: '互锁检查失败' };
  }
}

/**
 * 验证互锁条件
 * @param {Object} currentState - 当前状态
 * @param {Object} targetState - 目标状态
 * @returns {Object} 验证结果
 */
export function validateStateTransition(currentState, targetState) {
  const violations = [];

  // 检查 CH4 -> CH5 依赖
  if (targetState.ch5OilPumpOn === true && currentState.ch4PumpOn !== true) {
    violations.push('CH5 滑油泵需要 CH4 水泵先启动');
  }

  // 检查 CH6 充电条件
  if (targetState.ch6ChargingOn === true) {
    if (currentState.ch4PumpOn === true || currentState.ch5OilPumpOn === true) {
      violations.push('CH6 充电需要 CH4 和 CH5 都停止');
    }
  }

  // 检查加热器与充电的互斥
  if (targetState.heaterOn === true && currentState.ch6ChargingOn === true) {
    violations.push('加热器不能在与充电同时启动');
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}

/**
 * 获取推荐的下一步操作
 * @param {Object} currentState - 当前状态
 * @param {number} minTemp - 当前最低温度
 * @returns {Object} 推荐操作
 */
export function getRecommendedAction(currentState, minTemp) {
  // CH3: 相对低温警示 (25℃)
  if (minTemp <= 25 && !currentState.ch3AlarmOn) {
    return {
      channel: 'CH3',
      action: 'warning_light_on',
      reason: `相对低温: ${minTemp}℃ <= 25℃`,
    };
  }

  // CH4: 绝对低温加热 (22℃启动/60℃停止)
  if (minTemp <= 22 && !currentState.ch4PumpOn) {
    return {
      channel: 'CH4',
      action: 'pump_on',
      reason: `绝对低温: ${minTemp}℃ <= 22℃`,
    };
  }
  if (minTemp >= 60 && currentState.ch4PumpOn) {
    return {
      channel: 'CH4',
      action: 'pump_off',
      reason: `温度达标: ${minTemp}℃ >= 60℃`,
    };
  }

  // CH5: 滑油泵 (35/45/55℃各2分钟)
  if (currentState.ch4PumpOn) {
    if (minTemp >= 35 && !currentState.ch5Triggered35) {
      return {
        channel: 'CH5',
        action: 'oil_pump_on',
        duration: 120, // 2分钟
        reason: `触发35℃滑油泵`,
      };
    }
    if (minTemp >= 45 && !currentState.ch5Triggered45) {
      return {
        channel: 'CH5',
        action: 'oil_pump_on',
        duration: 120,
        reason: `触发45℃滑油泵`,
      };
    }
    if (minTemp >= 55 && !currentState.ch5Triggered55) {
      return {
        channel: 'CH5',
        action: 'oil_pump_on',
        duration: 120,
        reason: `触发55℃滑油泵`,
      };
    }
  }

  // CH6: 充电 (CH4和CH5都停止时允许)
  if (!currentState.ch4PumpOn && !currentState.ch5OilPumpOn && !currentState.ch6ChargingOn) {
    return {
      channel: 'CH6',
      action: 'charging_on',
      reason: 'CH4和CH5都停止，允许充电',
    };
  }

  return null;
}

export default {
  checkInterlock,
  validateStateTransition,
  getRecommendedAction,
};
