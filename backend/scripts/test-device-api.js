#!/usr/bin/env node

/**
 * 设备管理 API 测试脚本
 * 
 * Usage:
 *   node scripts/test-device-api.js
 * 
 * Environment:
 *   API_BASE_URL - 后端服务地址 (默认: http://localhost:3001)
 */

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3001/api/v1';

async function request(method, path, body) {
  const url = `${BASE_URL}${path}`;
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  const data = await response.json();
  
  return data;
}

async function testDeviceAPI() {
  console.log('🧪 测试设备管理 API...\n');
  console.log(`Base URL: ${BASE_URL}\n`);

  const testDeviceId = `TEST_${Date.now()}`;

  try {
    // 1. 注册设备
    console.log('1️⃣  注册设备...');
    const createRes = await request('/devices', 'POST', {
      deviceId: testDeviceId,
      name: '测试设备',
      location: '测试实验室',
      firmwareVersion: '1.0.0',
    });
    console.log('   状态:', createRes.code === 201 ? '✅ 成功' : '❌ 失败');
    console.log('   设备ID:', createRes.data?.deviceId || testDeviceId);

    // 2. 查询列表
    console.log('\n2️⃣  查询设备列表...');
    const listRes = await request('/devices?page=1&pageSize=10', 'GET');
    console.log('   状态:', listRes.code === 200 ? '✅ 成功' : '❌ 失败');
    console.log('   设备数:', listRes.data?.list?.length || 0);
    console.log('   总数:', listRes.data?.total || 0);

    // 3. 查询详情
    console.log('\n3️⃣  查询设备详情...');
    const detailRes = await request(`/devices/${testDeviceId}`, 'GET');
    console.log('   状态:', detailRes.code === 200 ? '✅ 成功' : '❌ 失败');
    console.log('   传感器配置数:', detailRes.data?.sensorConfigs?.length || 0);
    console.log('   阈值配置:', detailRes.data?.thresholdConfig ? '✅ 有' : '❌ 无');

    // 4. 更新设备信息
    console.log('\n4️⃣  更新设备信息...');
    const updateRes = await request(`/devices/${testDeviceId}`, 'PUT', {
      name: '更新后的设备名称',
      location: '新位置',
    });
    console.log('   状态:', updateRes.code === 200 ? '✅ 成功' : '❌ 失败');
    console.log('   新名称:', updateRes.data?.name);

    // 5. 获取配置
    console.log('\n5️⃣  获取设备配置...');
    const getConfigRes = await request(`/devices/${testDeviceId}/config`, 'GET');
    console.log('   状态:', getConfigRes.code === 200 ? '✅ 成功' : '❌ 失败');
    console.log('   CH3阈值:', getConfigRes.data?.threshold?.ch3Threshold);

    // 6. 更新配置
    console.log('\n6️⃣  更新设备配置...');
    const updateConfigRes = await request(`/devices/${testDeviceId}/config`, 'POST', {
      ch3Threshold: 26.0,
      ch4StartThreshold: 20.0,
      sensors: [
        { groupId: 1, sensorId: 1, name: '主传感器', enabled: true },
      ],
    });
    console.log('   状态:', updateConfigRes.code === 200 ? '✅ 成功' : '❌ 失败');
    console.log('   新CH3阈值:', updateConfigRes.data?.ch3Threshold);

    // 7. 验证重复注册
    console.log('\n7️⃣  验证重复注册...');
    const duplicateRes = await request('/devices', 'POST', {
      deviceId: testDeviceId,
      name: '重复设备',
    });
    console.log('   状态:', duplicateRes.code === 409 ? '✅ 正确拒绝(409)' : '❌ 未拒绝或状态码错误');

    // 8. 删除设备
    console.log('\n8️⃣  删除设备...');
    const deleteRes = await request(`/devices/${testDeviceId}`, 'DELETE');
    console.log('   状态:', deleteRes.code === 200 ? '✅ 成功' : '❌ 失败');

    // 9. 验证删除后查询
    console.log('\n9️⃣  验证删除后查询...');
    const notFoundRes = await request(`/devices/${testDeviceId}`, 'GET');
    console.log('   状态:', notFoundRes.code === 404 ? '✅ 正确返回404' : '❌ 未返回404');

    console.log('\n✨ 所有测试完成!');

  } catch (error) {
    console.error('\n❌ 测试过程中发生错误:', error);
    process.exit(1);
  }
}

testDeviceAPI();
