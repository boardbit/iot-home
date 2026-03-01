/**
 * 设备管理 API 集成测试
 * 
 * 测试范围:
 * - 设备注册/查询/更新/删除
 * - 传感器配置管理
 * - 阈值配置管理
 * - 错误处理
 */

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { POST as registerDevice, GET as listDevices } from '@/app/api/v1/devices/route';
import { GET as getDevice, PUT as updateDevice, DELETE as deleteDevice } from '@/app/api/v1/devices/[id]/route';
import { POST as updateConfig, GET as getConfig } from '@/app/api/v1/devices/[id]/config/route';

// Mock 依赖
jest.mock('@/lib/mqtt/client', () => ({
  publishConfig: jest.fn(),
}));

describe('设备管理 API 集成测试', () => {
  // 每个测试后清理数据
  afterEach(async () => {
    await prisma.sensorConfig.deleteMany();
    await prisma.thresholdConfig.deleteMany();
    await prisma.operationLog.deleteMany();
    await prisma.device.deleteMany();
  });

  describe('POST /api/v1/devices - 注册设备', () => {
    it('应成功注册新设备并返回 201', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices', {
        method: 'POST',
        body: JSON.stringify({
          deviceId: 'TEST001',
          name: '测试设备',
          location: '实验室A区',
          firmwareVersion: '1.0.0',
        }),
      });

      const response = await registerDevice(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.code).toBe(201);
      expect(data.data.deviceId).toBe('TEST001');
      expect(data.data.name).toBe('测试设备');
      expect(data.data.status).toBe('OFFLINE');
    });

    it('应自动创建 16 路传感器配置', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices', {
        method: 'POST',
        body: JSON.stringify({
          deviceId: 'TEST002',
          name: '测试设备2',
        }),
      });

      await registerDevice(request);

      const sensors = await prisma.sensorConfig.findMany({
        where: { deviceId: 'TEST002' },
      });

      expect(sensors).toHaveLength(16);
      
      // 验证传感器配置结构
      const sensor1 = sensors.find(s => s.groupId === 1 && s.sensorId === 1);
      expect(sensor1).toMatchObject({
        deviceId: 'TEST002',
        groupId: 1,
        sensorId: 1,
        name: '传感器 1-1',
        location: '位置 1-1',
        enabled: true,
      });
    });

    it('应自动创建默认阈值配置', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices', {
        method: 'POST',
        body: JSON.stringify({
          deviceId: 'TEST003',
          name: '测试设备3',
        }),
      });

      await registerDevice(request);

      const config = await prisma.thresholdConfig.findUnique({
        where: { deviceId: 'TEST003' },
      });

      expect(config).toMatchObject({
        deviceId: 'TEST003',
        ch3Threshold: 25.0,
        ch4StartThreshold: 22.0,
        ch4StopThreshold: 60.0,
        ch5Trigger35: false,
        ch5Trigger45: false,
        ch5Trigger55: false,
        ch5Duration: 120,
        ch6Enabled: true,
        hysteresis: 2.0,
      });
    });

    it('重复 deviceId 应返回 409', async () => {
      // 先注册一个设备
      await prisma.device.create({
        data: {
          deviceId: 'TEST004',
          name: '已有设备',
          status: 'OFFLINE',
        },
      });

      // 尝试重复注册
      const request = new NextRequest('http://localhost:3001/api/v1/devices', {
        method: 'POST',
        body: JSON.stringify({
          deviceId: 'TEST004',
          name: '重复设备',
        }),
      });

      const response = await registerDevice(request);
      const data = await response.json();

      expect(response.status).toBe(409);
      expect(data.code).toBe(409);
      expect(data.message).toContain('already exists');
    });

    it('缺少必填字段应返回 400', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices', {
        method: 'POST',
        body: JSON.stringify({
          // 缺少 deviceId 和 name
          location: '实验室',
        }),
      });

      const response = await registerDevice(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.code).toBe(400);
    });

    it('非法 deviceId 格式应返回 400', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices', {
        method: 'POST',
        body: JSON.stringify({
          deviceId: 'TEST@123', // 包含非法字符
          name: '测试设备',
        }),
      });

      const response = await registerDevice(request);
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/v1/devices - 查询设备列表', () => {
    beforeEach(async () => {
      // 创建测试数据
      await prisma.device.createMany({
        data: [
          { deviceId: 'DEV001', name: '设备A', status: 'ONLINE', location: '实验室' },
          { deviceId: 'DEV002', name: '设备B', status: 'OFFLINE', location: '车间' },
          { deviceId: 'DEV003', name: '设备C', status: 'ONLINE', location: '实验室' },
          { deviceId: 'DEV004', name: '测试设备D', status: 'ERROR', location: '仓库' },
        ],
      });
    });

    it('应返回设备列表', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices');
      const response = await listDevices(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.code).toBe(200);
      expect(data.data.list).toHaveLength(4);
      expect(data.data.total).toBe(4);
    });

    it('应支持分页查询', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices?page=1&pageSize=2');
      const response = await listDevices(request);
      const data = await response.json();

      expect(data.data.list).toHaveLength(2);
      expect(data.data.page).toBe(1);
      expect(data.data.pageSize).toBe(2);
      expect(data.data.totalPages).toBe(2);
    });

    it('应支持状态过滤', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices?status=ONLINE');
      const response = await listDevices(request);
      const data = await response.json();

      expect(data.data.list).toHaveLength(2);
      expect(data.data.list.every(d => d.status === 'ONLINE')).toBe(true);
    });

    it('应支持关键字搜索', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices?search=实验室');
      const response = await listDevices(request);
      const data = await response.json();

      expect(data.data.list).toHaveLength(2);
      expect(data.data.list.every(d => d.location === '实验室')).toBe(true);
    });

    it('应支持按名称搜索', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices?search=测试');
      const response = await listDevices(request);
      const data = await response.json();

      expect(data.data.list).toHaveLength(1);
      expect(data.data.list[0].name).toBe('测试设备D');
    });

    it('应按最后在线时间倒序排列', async () => {
      // 更新最后在线时间
      await prisma.device.update({
        where: { deviceId: 'DEV002' },
        data: { lastSeen: new Date('2026-02-27T12:00:00Z') },
      });
      await prisma.device.update({
        where: { deviceId: 'DEV001' },
        data: { lastSeen: new Date('2026-02-27T10:00:00Z') },
      });

      const request = new NextRequest('http://localhost:3001/api/v1/devices');
      const response = await listDevices(request);
      const data = await response.json();

      expect(data.data.list[0].deviceId).toBe('DEV002'); // 最晚在线
      expect(data.data.list[1].deviceId).toBe('DEV001');
    });
  });

  describe('GET /api/v1/devices/:id - 查询设备详情', () => {
    beforeEach(async () => {
      await prisma.device.create({
        data: {
          deviceId: 'DETAIL001',
          name: '详情测试设备',
          status: 'ONLINE',
          location: '测试实验室',
          firmwareVersion: '2.0.0',
        },
      });

      // 创建传感器配置
      await prisma.sensorConfig.createMany({
        data: [
          { deviceId: 'DETAIL001', groupId: 1, sensorId: 1, name: '传感器1', enabled: true },
          { deviceId: 'DETAIL001', groupId: 1, sensorId: 2, name: '传感器2', enabled: false },
        ],
      });

      // 创建阈值配置
      await prisma.thresholdConfig.create({
        data: {
          deviceId: 'DETAIL001',
          ch3Threshold: 26.0,
          ch4StartThreshold: 21.0,
        },
      });

      // 创建告警
      await prisma.alarm.createMany({
        data: [
          { deviceId: 'DETAIL001', type: 'RELATIVE_LOW', level: 'WARNING', message: '温度偏低', acknowledged: false },
          { deviceId: 'DETAIL001', type: 'DEVICE_OFFLINE', level: 'CRITICAL', message: '设备离线', acknowledged: true },
        ],
      });
    });

    it('应返回设备完整详情', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/DETAIL001');
      const response = await getDevice(request, { params: Promise.resolve({ id: 'DETAIL001' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.deviceId).toBe('DETAIL001');
      expect(data.data.name).toBe('详情测试设备');
      expect(data.data.sensorConfigs).toHaveLength(2);
      expect(data.data.thresholdConfig).toBeDefined();
      expect(data.data.alarms).toHaveLength(1); // 只返回未确认告警
    });

    it('不存在的设备应返回 404', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/NOTEXIST');
      const response = await getDevice(request, { params: Promise.resolve({ id: 'NOTEXIST' }) });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.code).toBe(404);
    });
  });

  describe('PUT /api/v1/devices/:id - 更新设备信息', () => {
    beforeEach(async () => {
      await prisma.device.create({
        data: {
          deviceId: 'UPDATE001',
          name: '原名称',
          status: 'OFFLINE',
          location: '原位置',
        },
      });
    });

    it('应成功更新设备信息', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/UPDATE001', {
        method: 'PUT',
        body: JSON.stringify({
          name: '新名称',
          location: '新位置',
          firmwareVersion: '2.0.0',
        }),
      });

      const response = await updateDevice(request, { params: Promise.resolve({ id: 'UPDATE001' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.name).toBe('新名称');
      expect(data.data.location).toBe('新位置');

      // 验证操作日志
      const logs = await prisma.operationLog.findMany({
        where: { deviceId: 'UPDATE001', action: 'UPDATE_DEVICE' },
      });
      expect(logs).toHaveLength(1);
    });

    it('更新状态应生效', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/UPDATE001', {
        method: 'PUT',
        body: JSON.stringify({ status: 'MAINTENANCE' }),
      });

      const response = await updateDevice(request, { params: Promise.resolve({ id: 'UPDATE001' }) });
      const data = await response.json();

      expect(data.data.status).toBe('MAINTENANCE');
    });

    it('不存在的设备应返回 404', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/NOTEXIST', {
        method: 'PUT',
        body: JSON.stringify({ name: '新名称' }),
      });

      const response = await updateDevice(request, { params: Promise.resolve({ id: 'NOTEXIST' }) });
      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/v1/devices/:id - 删除设备', () => {
    beforeEach(async () => {
      await prisma.device.create({
        data: {
          deviceId: 'DELETE001',
          name: '待删除设备',
          status: 'OFFLINE',
        },
      });
      await prisma.sensorConfig.create({
        data: { deviceId: 'DELETE001', groupId: 1, sensorId: 1, enabled: true },
      });
      await prisma.thresholdConfig.create({
        data: { deviceId: 'DELETE001', ch3Threshold: 25.0 },
      });
    });

    it('应成功删除设备及关联配置', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/DELETE001', {
        method: 'DELETE',
      });

      const response = await deleteDevice(request, { params: Promise.resolve({ id: 'DELETE001' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.deleted).toBe(true);

      // 验证设备已删除
      const device = await prisma.device.findUnique({
        where: { deviceId: 'DELETE001' },
      });
      expect(device).toBeNull();

      // 验证关联配置已删除
      const sensors = await prisma.sensorConfig.findMany({
        where: { deviceId: 'DELETE001' },
      });
      expect(sensors).toHaveLength(0);
    });

    it('应记录删除操作日志', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/DELETE001', {
        method: 'DELETE',
      });

      await deleteDevice(request, { params: Promise.resolve({ id: 'DELETE001' }) });

      const logs = await prisma.operationLog.findMany({
        where: { deviceId: 'DELETE001', action: 'DELETE_DEVICE' },
      });
      expect(logs).toHaveLength(1);
    });
  });

  describe('POST /api/v1/devices/:id/config - 更新配置', () => {
    beforeEach(async () => {
      await prisma.device.create({
        data: {
          deviceId: 'CONFIG001',
          name: '配置测试设备',
          status: 'ONLINE',
        },
      });
      await prisma.thresholdConfig.create({
        data: {
          deviceId: 'CONFIG001',
          ch3Threshold: 25.0,
          ch4StartThreshold: 22.0,
          ch4StopThreshold: 60.0,
        },
      });
      await prisma.sensorConfig.create({
        data: { deviceId: 'CONFIG001', groupId: 1, sensorId: 1, name: '原名称', enabled: true },
      });
    });

    it('应成功更新阈值配置', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/CONFIG001/config', {
        method: 'POST',
        body: JSON.stringify({
          ch3Threshold: 28.0,
          ch4StartThreshold: 20.0,
        }),
      });

      const response = await updateConfig(request, { params: Promise.resolve({ id: 'CONFIG001' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.ch3Threshold).toBe(28.0);
      expect(data.data.ch4StartThreshold).toBe(20.0);
    });

    it('ch4StartThreshold >= ch4StopThreshold 应返回 400', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/CONFIG001/config', {
        method: 'POST',
        body: JSON.stringify({
          ch4StartThreshold: 65.0, // 大于停止阈值
          ch4StopThreshold: 60.0,
        }),
      });

      const response = await updateConfig(request, { params: Promise.resolve({ id: 'CONFIG001' }) });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.message).toContain('less than');
    });

    it('应支持更新传感器配置', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/CONFIG001/config', {
        method: 'POST',
        body: JSON.stringify({
          sensors: [
            { groupId: 1, sensorId: 1, name: '新名称', location: '新位置', enabled: false },
          ],
        }),
      });

      const response = await updateConfig(request, { params: Promise.resolve({ id: 'CONFIG001' }) });
      expect(response.status).toBe(200);

      const sensor = await prisma.sensorConfig.findFirst({
        where: { deviceId: 'CONFIG001', groupId: 1, sensorId: 1 },
      });
      expect(sensor?.name).toBe('新名称');
      expect(sensor?.enabled).toBe(false);
    });

    it('应记录配置更新日志', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/CONFIG001/config', {
        method: 'POST',
        body: JSON.stringify({ ch3Threshold: 30.0 }),
      });

      await updateConfig(request, { params: Promise.resolve({ id: 'CONFIG001' }) });

      const logs = await prisma.operationLog.findMany({
        where: { deviceId: 'CONFIG001', action: 'UPDATE_CONFIG' },
      });
      expect(logs).toHaveLength(1);
    });
  });

  describe('GET /api/v1/devices/:id/config - 获取配置', () => {
    beforeEach(async () => {
      await prisma.device.create({
        data: {
          deviceId: 'GETCONFIG001',
          name: '获取配置测试',
          status: 'ONLINE',
        },
      });
      await prisma.thresholdConfig.create({
        data: {
          deviceId: 'GETCONFIG001',
          ch3Threshold: 25.0,
          ch4StartThreshold: 22.0,
        },
      });
      await prisma.sensorConfig.create({
        data: { deviceId: 'GETCONFIG001', groupId: 1, sensorId: 1, name: '传感器1', enabled: true },
      });
    });

    it('应返回设备配置信息', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/devices/GETCONFIG001/config');
      const response = await getConfig(request, { params: Promise.resolve({ id: 'GETCONFIG001' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.threshold).toBeDefined();
      expect(data.data.sensors).toHaveLength(1);
    });
  });
});
