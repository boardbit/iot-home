#!/usr/bin/env node

/**
 * Story 3.7 认证功能手动测试脚本
 * 调试 JWT、密码、RBAC 核心功能
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { ROLES, PERMISSIONS, ROLE_PERMISSIONS, hasPermission } from '../src/lib/auth/rbac.js';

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

// ========== JWT 测试 ==========
function testJWT() {
  logHeader('🔐 JWT 功能测试');

  const JWT_SECRET = 'test-secret-key';
  const payload = { userId: 1, role: 'admin' };

  // 生成 Token
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
  log(`生成 Token: ${token.substring(0, 50)}...`, 'cyan');
  assert(token.split('.').length === 3, 'Token 格式正确 (3 部分)');

  // 验证 Token
  const decoded = jwt.verify(token, JWT_SECRET);
  assert(decoded.userId === 1, '解码后 userId 正确');
  assert(decoded.role === 'admin', '解码后 role 正确');
  assert(decoded.exp !== undefined, 'Token 包含过期时间');
  assert(decoded.iat !== undefined, 'Token 包含签发时间');

  // 验证无效 Token
  try {
    jwt.verify('invalid.token.here', JWT_SECRET);
    assert(false, '无效 Token 应抛出错误');
  } catch (e) {
    assert(true, '无效 Token 正确被拒绝');
  }

  // 验证过期 Token
  const expiredToken = jwt.sign({ userId: 1 }, JWT_SECRET, { expiresIn: '-1s' });
  try {
    jwt.verify(expiredToken, JWT_SECRET);
    assert(false, '过期 Token 应抛出错误');
  } catch (e) {
    assert(true, '过期 Token 正确被拒绝');
  }

  log('\nJWT 测试结果:', 'bright');
  log(`  通过: ${passed}`, 'green');
}

// ========== 密码测试 ==========
async function testPassword() {
  logHeader('🔑 密码加密测试');
  const startPassed = passed;

  const password = 'TestPassword123!';

  // 加密密码
  const hash = await bcrypt.hash(password, 10);
  log(`密码哈希: ${hash.substring(0, 30)}...`, 'cyan');
  assert(hash !== password, '哈希与明文不同');
  assert(hash.startsWith('$2'), '哈希格式正确 (bcrypt)');

  // 验证正确密码
  const valid = await bcrypt.compare(password, hash);
  assert(valid === true, '正确密码验证通过');

  // 验证错误密码
  const invalid = await bcrypt.compare('WrongPassword', hash);
  assert(invalid === false, '错误密码验证失败');

  // 相同密码不同哈希（加盐）
  const hash2 = await bcrypt.hash(password, 10);
  assert(hash !== hash2, '相同密码产生不同哈希（加盐）');

  log('\n密码测试结果:', 'bright');
  log(`  通过: ${passed - startPassed}`, 'green');
}

// ========== RBAC 测试 ==========
function testRBAC() {
  logHeader('🔒 RBAC 权限测试');
  const startPassed = passed;

  // 角色权限数量
  log('\n角色权限数量:', 'cyan');
  log(`  Admin: ${ROLE_PERMISSIONS[ROLES.ADMIN].length}`, 'blue');
  log(`  Operator: ${ROLE_PERMISSIONS[ROLES.OPERATOR].length}`, 'blue');
  log(`  Viewer: ${ROLE_PERMISSIONS[ROLES.VIEWER].length}`, 'blue');

  assert(ROLE_PERMISSIONS[ROLES.ADMIN].length === 11, 'Admin 有 11 个权限');
  assert(ROLE_PERMISSIONS[ROLES.OPERATOR].length === 7, 'Operator 有 7 个权限');
  assert(ROLE_PERMISSIONS[ROLES.VIEWER].length === 4, 'Viewer 有 4 个权限');

  // Admin 权限检查
  assert(hasPermission(ROLES.ADMIN, PERMISSIONS.USERS_DELETE), 'Admin 可删除用户');
  assert(hasPermission(ROLES.ADMIN, PERMISSIONS.DEVICES_CONTROL), 'Admin 可控制设备');
  assert(hasPermission(ROLES.ADMIN, PERMISSIONS.SETTINGS_WRITE), 'Admin 可修改设置');

  // Operator 权限检查
  assert(hasPermission(ROLES.OPERATOR, PERMISSIONS.DEVICES_CONTROL), 'Operator 可控制设备');
  assert(hasPermission(ROLES.OPERATOR, PERMISSIONS.ALARMS_ACK), 'Operator 可确认告警');
  assert(!hasPermission(ROLES.OPERATOR, PERMISSIONS.USERS_DELETE), 'Operator 不可删除用户');
  assert(!hasPermission(ROLES.OPERATOR, PERMISSIONS.USERS_CREATE), 'Operator 不可创建用户');

  // Viewer 权限检查
  assert(hasPermission(ROLES.VIEWER, PERMISSIONS.DEVICES_READ), 'Viewer 可查看设备');
  assert(hasPermission(ROLES.VIEWER, PERMISSIONS.ALARMS_READ), 'Viewer 可查看告警');
  assert(!hasPermission(ROLES.VIEWER, PERMISSIONS.DEVICES_CONTROL), 'Viewer 不可控制设备');
  assert(!hasPermission(ROLES.VIEWER, PERMISSIONS.ALARMS_ACK), 'Viewer 不可确认告警');

  // 无效角色
  assert(!hasPermission('INVALID_ROLE', PERMISSIONS.DEVICES_READ), '无效角色返回 false');

  log('\nRBAC 测试结果:', 'bright');
  log(`  通过: ${passed - startPassed}`, 'green');
}

// ========== 主函数 ==========
async function main() {
  logHeader('🧪 Story 3.7 认证功能手动测试');
  log('测试环境: Node.js ' + process.version, 'blue');
  log('测试时间: ' + new Date().toLocaleString(), 'blue');

  try {
    testJWT();
    await testPassword();
    testRBAC();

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
