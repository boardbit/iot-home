#!/usr/bin/env node

/**
 * Story 3.7 认证 API 手动测试脚本
 * Usage: node scripts/test-auth-api.js [baseUrl]
 * Example: node scripts/test-auth-api.js http://localhost:3000
 */

const BASE_URL = process.argv[2] || process.env.API_BASE_URL || 'http://localhost:3000';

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

// 存储测试数据
const testData = {
  username: `testuser_${Date.now()}`,
  email: `test_${Date.now()}@example.com`,
  password: 'TestPassword123!',
  token: null,
  userId: null,
};

/**
 * 发送 HTTP 请求
 */
async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const startTime = Date.now();
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    
    const duration = Date.now() - startTime;
    const data = await response.json().catch(() => null);
    
    return {
      status: response.status,
      data,
      duration,
      ok: response.ok,
    };
  } catch (error) {
    return {
      status: 0,
      data: null,
      duration: Date.now() - startTime,
      ok: false,
      error: error.message,
    };
  }
}

/**
 * 测试注册
 */
async function testRegister() {
  logHeader('📝 测试: 用户注册');
  
  log(`用户名: ${testData.username}`, 'cyan');
  log(`邮箱: ${testData.email}`, 'cyan');
  
  const response = await request('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      username: testData.username,
      email: testData.email,
      password: testData.password,
      role: 'viewer',
    }),
  });
  
  log(`状态码: ${response.status} (${response.duration}ms)`);
  
  if (response.ok) {
    log('✅ 注册成功', 'green');
    log(`用户ID: ${response.data?.data?.id}`, 'cyan');
    testData.userId = response.data?.data?.id;
    return true;
  } else {
    log(`❌ 注册失败: ${response.data?.message || response.error}`, 'red');
    return false;
  }
}

/**
 * 测试重复注册
 */
async function testDuplicateRegister() {
  logHeader('📝 测试: 重复注册（应失败）');
  
  const response = await request('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      username: testData.username,
      email: testData.email,
      password: testData.password,
    }),
  });
  
  log(`状态码: ${response.status}`);
  
  if (response.status === 409) {
    log('✅ 正确拒绝重复注册 (409)', 'green');
    return true;
  } else {
    log(`❌ 期望 409，得到 ${response.status}`, 'red');
    return false;
  }
}

/**
 * 测试登录
 */
async function testLogin() {
  logHeader('🔑 测试: 用户登录');
  
  const response = await request('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      username: testData.username,
      password: testData.password,
    }),
  });
  
  log(`状态码: ${response.status} (${response.duration}ms)`);
  
  if (response.ok) {
    log('✅ 登录成功', 'green');
    testData.token = response.data?.data?.token;
    log(`Token: ${testData.token?.substring(0, 30)}...`, 'cyan');
    log(`角色: ${response.data?.data?.user?.role}`, 'cyan');
    return true;
  } else {
    log(`❌ 登录失败: ${response.data?.message || response.error}`, 'red');
    return false;
  }
}

/**
 * 测试错误密码
 */
async function testWrongPassword() {
  logHeader('🔑 测试: 错误密码（应失败）');
  
  const response = await request('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      username: testData.username,
      password: 'WrongPassword123!',
    }),
  });
  
  log(`状态码: ${response.status}`);
  
  if (response.status === 401) {
    log('✅ 正确拒绝错误密码 (401)', 'green');
    return true;
  } else {
    log(`❌ 期望 401，得到 ${response.status}`, 'red');
    return false;
  }
}

/**
 * 测试获取当前用户
 */
async function testGetMe() {
  logHeader('👤 测试: 获取当前用户信息');
  
  if (!testData.token) {
    log('❌ 无 Token，跳过测试', 'yellow');
    return false;
  }
  
  const response = await request('/api/v1/auth/me', {
    headers: {
      'Authorization': `Bearer ${testData.token}`,
    },
  });
  
  log(`状态码: ${response.status} (${response.duration}ms)`);
  
  if (response.ok) {
    log('✅ 获取用户信息成功', 'green');
    log(`用户名: ${response.data?.data?.username}`, 'cyan');
    log(`角色: ${response.data?.data?.role}`, 'cyan');
    return true;
  } else {
    log(`❌ 获取失败: ${response.data?.message || response.error}`, 'red');
    return false;
  }
}

/**
 * 测试无 Token 访问
 */
async function testNoToken() {
  logHeader('👤 测试: 无 Token 访问（应失败）');
  
  const response = await request('/api/v1/auth/me');
  
  log(`状态码: ${response.status}`);
  
  if (response.status === 401) {
    log('✅ 正确拒绝无 Token 请求 (401)', 'green');
    return true;
  } else {
    log(`❌ 期望 401，得到 ${response.status}`, 'red');
    return false;
  }
}

/**
 * 测试登出
 */
async function testLogout() {
  logHeader('🚪 测试: 用户登出');
  
  if (!testData.token) {
    log('❌ 无 Token，跳过测试', 'yellow');
    return false;
  }
  
  const response = await request('/api/v1/auth/logout', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${testData.token}`,
    },
  });
  
  log(`状态码: ${response.status} (${response.duration}ms)`);
  
  if (response.ok) {
    log('✅ 登出成功', 'green');
    return true;
  } else {
    log(`❌ 登出失败: ${response.data?.message || response.error}`, 'red');
    return false;
  }
}

/**
 * 运行所有测试
 */
async function runAllTests() {
  logHeader('🧪 Story 3.7 认证 API 测试套件');
  log(`测试地址: ${BASE_URL}`, 'blue');
  log(`测试时间: ${new Date().toLocaleString()}`, 'blue');
  
  const results = [];
  
  // 按顺序运行测试
  results.push({ name: '用户注册', result: await testRegister() });
  results.push({ name: '重复注册', result: await testDuplicateRegister() });
  results.push({ name: '用户登录', result: await testLogin() });
  results.push({ name: '错误密码', result: await testWrongPassword() });
  results.push({ name: '获取当前用户', result: await testGetMe() });
  results.push({ name: '无 Token 访问', result: await testNoToken() });
  results.push({ name: '用户登出', result: await testLogout() });
  
  // 测试总结
  logHeader('📊 测试结果总结');
  
  const passed = results.filter((r) => r.result).length;
  const failed = results.filter((r) => !r.result).length;
  
  results.forEach(({ name, result }) => {
    const icon = result ? '✅' : '❌';
    const color = result ? 'green' : 'red';
    log(`${icon} ${name}`, color);
  });
  
  console.log('\n' + '-'.repeat(60));
  log(`总计: ${results.length} | 通过: ${passed} | 失败: ${failed}`, 'bright');
  
  if (failed === 0) {
    log('\n🎉 所有测试通过！', 'green');
    process.exit(0);
  } else {
    log(`\n⚠️ ${failed} 个测试失败`, 'red');
    process.exit(1);
  }
}

// 运行测试
runAllTests().catch((error) => {
  console.error('测试运行失败:', error);
  process.exit(1);
});
