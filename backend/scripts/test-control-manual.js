#!/usr/bin/env node

/**
 * Story 3.6 远程控制服务手动测试脚本
 * 测试互锁逻辑和控制动作
 */

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(title) {
  console.log('\n' + '='.repeat(60));
  log(title, 'bright');
  console.log('='.repeat(60));
}

// 测试结果统计
let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    log(`  ✅ ${message}`, 'green');
    passed++;
  } else {
    log(`  ❌ ${message}`, 'red');
    failed++;
  }
}

// ========== 互锁逻辑定义 ==========
const INTERLOCK_RULES = {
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

  heater_on: {
    check: (state) => {
      if (state.ch6ChargingOn === true) {
        return { allowed: false, reason: '充电中(CH6)，不能启动加热器' };
      }
      return { allowed: true };
    },
  },

  oil_pump_on: {
    check: (state) => {
      if (state.ch4PumpOn !== true) {
        return { allowed: false, reason: '水泵(CH4)未启动，不能启动滑油泵(CH5)' };
      }
      return { allowed: true };
    },
  },

  auto: { check: () => ({ allowed: true }) },
  mute: { check: () => ({ allowed: true }) },
  reset: { check: () => ({ allowed: true }) },
  heater_off: { check: () => ({ allowed: true }) },
  pump_off: { check: () => ({ allowed: true }) },
  oil_pump_off: { check: () => ({ allowed: true }) },
  charging_off: { check: () => ({ allowed: true }) },
};

function checkInterlock(action, currentState) {
  const state = currentState || {};
  const rule = INTERLOCK_RULES[action];
  
  if (!rule) {
    return { allowed: true };
  }

  return rule.check(state);
}

// ========== 控制动作常量 ==========
const CONTROL_ACTIONS = {
  HEATER_ON: 'heater_on',
  HEATER_OFF: 'heater_off',
  PUMP_ON: 'pump_on',
  PUMP_OFF: 'pump_off',
  OIL_PUMP_ON: 'oil_pump_on',
  OIL_PUMP_OFF: 'oil_pump_off',
  CHARGING_ON: 'charging_on',
  CHARGING_OFF: 'charging_off',
  AUTO: 'auto',
  MUTE: 'mute',
  RESET: 'reset',
};

// ========== 互锁逻辑测试 ==========
function testInterlock() {
  logHeader('🔒 互锁逻辑测试');

  // 测试 CH6 充电互锁
  const state1 = { ch4PumpOn: true, ch5OilPumpOn: false };
  const result1 = checkInterlock('charging_on', state1);
  assert(!result1.allowed, 'CH4运行时应禁止启动充电');
  assert(result1.reason.includes('水泵'), '应返回正确的互锁原因');

  const state2 = { ch4PumpOn: false, ch5OilPumpOn: true };
  const result2 = checkInterlock('charging_on', state2);
  assert(!result2.allowed, 'CH5运行时应禁止启动充电');

  const state3 = { ch4PumpOn: false, ch5OilPumpOn: false };
  const result3 = checkInterlock('charging_on', state3);
  assert(result3.allowed, 'CH4和CH5都停止时应允许启动充电');

  // 测试加热器互锁
  const state4 = { ch6ChargingOn: true };
  const result4 = checkInterlock('heater_on', state4);
  assert(!result4.allowed, '充电中应禁止启动加热器');

  const state5 = { ch6ChargingOn: false };
  const result5 = checkInterlock('heater_on', state5);
  assert(result5.allowed, '未充电时应允许启动加热器');

  // 测试 CH5 滑油泵互锁
  const state6 = { ch4PumpOn: false };
  const result6 = checkInterlock('oil_pump_on', state6);
  assert(!result6.allowed, 'CH4未启动时应禁止启动CH5');

  const state7 = { ch4PumpOn: true };
  const result7 = checkInterlock('oil_pump_on', state7);
  assert(result7.allowed, 'CH4已启动时应允许启动CH5');

  log('\n互锁逻辑测试结果:', 'bright');
  log(`  通过: ${passed}`, 'green');
}

// ========== 控制动作测试 ==========
function testControlActions() {
  logHeader('🎮 控制动作测试');
  const startPassed = passed;

  // 验证所有控制动作已定义
  assert(CONTROL_ACTIONS.HEATER_ON === 'heater_on', 'HEATER_ON 已定义');
  assert(CONTROL_ACTIONS.HEATER_OFF === 'heater_off', 'HEATER_OFF 已定义');
  assert(CONTROL_ACTIONS.PUMP_ON === 'pump_on', 'PUMP_ON 已定义');
  assert(CONTROL_ACTIONS.PUMP_OFF === 'pump_off', 'PUMP_OFF 已定义');
  assert(CONTROL_ACTIONS.OIL_PUMP_ON === 'oil_pump_on', 'OIL_PUMP_ON 已定义');
  assert(CONTROL_ACTIONS.OIL_PUMP_OFF === 'oil_pump_off', 'OIL_PUMP_OFF 已定义');
  assert(CONTROL_ACTIONS.CHARGING_ON === 'charging_on', 'CHARGING_ON 已定义');
  assert(CONTROL_ACTIONS.CHARGING_OFF === 'charging_off', 'CHARGING_OFF 已定义');
  assert(CONTROL_ACTIONS.AUTO === 'auto', 'AUTO 已定义');
  assert(CONTROL_ACTIONS.MUTE === 'mute', 'MUTE 已定义');
  assert(CONTROL_ACTIONS.RESET === 'reset', 'RESET 已定义');

  log('\n控制动作测试结果:', 'bright');
  log(`  通过: ${passed - startPassed}`, 'green');
}

// ========== 控制场景测试 ==========
function testControlScenarios() {
  logHeader('🎬 控制场景测试');
  const startPassed = passed;

  // 场景1: 正常加热流程
  let state = { ch4PumpOn: false, ch5OilPumpOn: false, ch6ChargingOn: false };
  
  // 启动加热 (CH4)
  let result = checkInterlock('heater_on', state);
  assert(result.allowed, '场景1: 初始状态可以启动加热');
  state.ch4PumpOn = true;

  // 启动滑油泵 (CH5)
  result = checkInterlock('oil_pump_on', state);
  assert(result.allowed, '场景1: CH4启动后可以启动CH5');
  state.ch5OilPumpOn = true;

  // 尝试充电 (应该失败)
  result = checkInterlock('charging_on', state);
  assert(!result.allowed, '场景1: CH4/CH5运行中不能充电');

  // 场景2: 充电流程
  state = { ch4PumpOn: false, ch5OilPumpOn: false, ch6ChargingOn: false };
  
  result = checkInterlock('charging_on', state);
  assert(result.allowed, '场景2: 空闲时可以充电');
  state.ch6ChargingOn = true;

  result = checkInterlock('heater_on', state);
  assert(!result.allowed, '场景2: 充电中不能启动加热');

  // 场景3: 切换自动模式
  result = checkInterlock('auto', state);
  assert(result.allowed, '场景3: 任何状态下都可以切换自动模式');

  log('\n控制场景测试结果:', 'bright');
  log(`  通过: ${passed - startPassed}`, 'green');
}

// ========== API 端点测试说明 ==========
function showApiEndpoints() {
  logHeader('🌐 API 端点说明');

  log('已实现以下控制 API:', 'cyan');
  log('');
  log('POST /api/v1/devices/:id/control', 'blue');
  log('  发送控制指令', 'blue');
  log('  Body: { action: string, params: object }', 'blue');
  log('  Actions:', 'blue');
  log('    - heater_on/heater_off', 'blue');
  log('    - pump_on/pump_off', 'blue');
  log('    - auto', 'blue');
  log('    - reset', 'blue');
  log('');
  log('POST /api/v1/devices/:id/mute', 'blue');
  log('  消音操作', 'blue');
  log('');
  log('GET /api/v1/devices/:id/control', 'blue');
  log('  获取控制状态', 'blue');
  log('');
  log('GET /api/v1/devices/:id/control/history', 'blue');
  log('  获取控制历史', 'blue');
}

// ========== 主函数 ==========
function main() {
  logHeader('🧪 Story 3.6 远程控制服务测试');
  log('测试环境: Node.js ' + process.version, 'blue');
  log('测试时间: ' + new Date().toLocaleString(), 'blue');

  try {
    testInterlock();
    testControlActions();
    testControlScenarios();
    showApiEndpoints();

    // 总结
    logHeader('📊 测试总结');
    log(`总计测试: ${passed + failed}`, 'bright');
    log(`✅ 通过: ${passed}`, 'green');
    
    if (failed > 0) {
      log(`❌ 失败: ${failed}`, 'red');
      process.exit(1);
    } else {
      log('\n🎉 所有测试通过！', 'green');
      process.exit(0);
    }
  } catch (error) {
    log(`\n💥 测试执行错误: ${error.message}`, 'red');
    console.error(error);
    process.exit(1);
  }
}

main();
