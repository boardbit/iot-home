#!/usr/bin/env node

/**
 * Story 3.6 远程控制服务测试脚本
 * Usage: node scripts/test-control-service.js
 */

import { 
  getControlService, 
  CONTROL_ACTIONS,
  ControlService 
} from '../src/lib/control/control-service.js';
import { 
  checkInterlock 
} from '../src/lib/control/interlock.js';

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
  assert(CONTROL_ACTIONS.AUTO === 'auto', 'AUTO 已定义');
  assert(CONTROL_ACTIONS.MUTE === 'mute', 'MUTE 已定义');
  assert(CONTROL_ACTIONS.RESET === 'reset', 'RESET 已定义');

  // 验证控制通道
  assert(typeof ControlService !== 'undefined', 'ControlService 类已定义');

  log('\n控制动作测试结果:', 'bright');
  log(`  通过: ${passed - startPassed}`, 'green');
}

// ========== 控制状态管理测试 ==========
async function testControlState() {
  logHeader('📊 控制状态管理测试');
  const startPassed = passed;

  const service = new ControlService();
  const deviceId = 'TEST_DEVICE_001';

  // 测试获取默认状态
  const defaultState = await service.getControlState(deviceId);
  assert(defaultState.deviceId === deviceId, '默认状态包含设备ID');
  assert(defaultState.heaterOn === false, '默认加热器状态为关闭');
  assert(defaultState.pumpOn === false, '默认水泵状态为关闭');
  assert(defaultState.autoMode === true, '默认为自动模式');

  // 测试状态更新
  await service.updateControlState(deviceId, CONTROL_ACTIONS.HEATER_ON, {});
  const updatedState = service.controlStates.get(deviceId);
  assert(updatedState.heaterOn === true, '加热器状态已更新为开启');
  assert(updatedState.ch4PumpOn === true, 'CH4水泵状态已同步开启');

  await service.updateControlState(deviceId, CONTROL_ACTIONS.HEATER_OFF, {});
  const offState = service.controlStates.get(deviceId);
  assert(offState.heaterOn === false, '加热器状态已更新为关闭');
  assert(offState.ch4PumpOn === false, 'CH4水泵状态已同步关闭');

  // 测试切换到自动模式
  await service.updateControlState(deviceId, CONTROL_ACTIONS.AUTO, {});
  const autoState = service.controlStates.get(deviceId);
  assert(autoState.autoMode === true, '自动模式已开启');

  // 测试消音
  await service.updateControlState(deviceId, CONTROL_ACTIONS.MUTE, {});
  const muteState = service.controlStates.get(deviceId);
  assert(muteState.ch3AlarmOn === false, '告警已静音');

  log('\n控制状态管理测试结果:', 'bright');
  log(`  通过: ${passed - startPassed}`, 'green');
}

// ========== 主函数 ==========
async function main() {
  logHeader('🧪 Story 3.6 远程控制服务测试');
  log('测试环境: Node.js ' + process.version, 'blue');
  log('测试时间: ' + new Date().toLocaleString(), 'blue');

  try {
    testInterlock();
    testControlActions();
    await testControlState();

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
