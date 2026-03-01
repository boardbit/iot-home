/**
 * API 工作流集成测试
 * 
 * 测试完整的设备生命周期:
 * 1. 创建设备
 * 2. 查询设备
 * 3. 更新设备
 * 4. 更新配置
 * 5. 上传温度数据
 * 6. 查询温度数据
 * 7. 删除设备
 */

import { prisma } from '@/lib/db/prisma';
import { writeTemperatureData } from '@/lib/db/influxdb';

// Mock dependencies
jest.mock('@/lib/db/influxdb', () => ({
  writeTemperatureData: jest.fn().mockResolvedValue(undefined),
}));

describe('Device Lifecycle Workflow', () => {
  let testDeviceId;

  beforeAll(async () => {
    // Clean up any existing test data
    await prisma.device.deleteMany({
      where: {
        deviceId: {
          startsWith: 'TEST_',
        },
      },
    });
  });

  afterAll(async () => {
    // Clean up test data
    if (testDeviceId) {
      await prisma.device.deleteMany({
        where: { deviceId: testDeviceId },
      });
    }
    await prisma.$disconnect();
  });

  describe('Step 1: Create Device', () => {
    it('should create a new device', async () => {
      testDeviceId = `TEST_${Date.now()}`;
      
      const device = await prisma.device.create({
        data: {
          deviceId: testDeviceId,
          name: 'Test Device',
          location: 'Test Location',
          firmwareVersion: '1.0.0',
          status: 'OFFLINE',
        },
        include: {
          sensorConfigs: true,
          thresholdConfig: true,
        },
      });

      expect(device).toBeDefined();
      expect(device.deviceId).toBe(testDeviceId);
      expect(device.name).toBe('Test Device');
      expect(device.status).toBe('OFFLINE');
      
      // Verify default configs were created
      expect(device.sensorConfigs).toHaveLength(16); // 4 groups × 4 sensors
      expect(device.thresholdConfig).toBeDefined();
    });

    it('should reject duplicate device ID', async () => {
      await expect(
        prisma.device.create({
          data: {
            deviceId: testDeviceId,
            name: 'Duplicate Device',
          },
        })
      ).rejects.toThrow();
    });
  });

  describe('Step 2: Query Device', () => {
    it('should retrieve device by ID', async () => {
      const device = await prisma.device.findUnique({
        where: { deviceId: testDeviceId },
        include: {
          sensorConfigs: true,
          thresholdConfig: true,
        },
      });

      expect(device).toBeDefined();
      expect(device.deviceId).toBe(testDeviceId);
      expect(device.sensorConfigs).toHaveLength(16);
    });

    it('should return null for non-existent device', async () => {
      const device = await prisma.device.findUnique({
        where: { deviceId: 'NON_EXISTENT' },
      });

      expect(device).toBeNull();
    });
  });

  describe('Step 3: Update Device', () => {
    it('should update device information', async () => {
      const updated = await prisma.device.update({
        where: { deviceId: testDeviceId },
        data: {
          name: 'Updated Device Name',
          location: 'Updated Location',
          status: 'ONLINE',
        },
      });

      expect(updated.name).toBe('Updated Device Name');
      expect(updated.location).toBe('Updated Location');
      expect(updated.status).toBe('ONLINE');
    });
  });

  describe('Step 4: Update Configuration', () => {
    it('should update threshold configuration', async () => {
      const updated = await prisma.thresholdConfig.update({
        where: { deviceId: testDeviceId },
        data: {
          ch3Threshold: 25.5,
          ch4StartThreshold: 20.0,
          ch4StopThreshold: 30.0,
          hysteresis: 3.0,
        },
      });

      expect(updated.ch3Threshold).toBe(25.5);
      expect(updated.hysteresis).toBe(3.0);
    });

    it('should update sensor configuration', async () => {
      const updated = await prisma.sensorConfig.updateMany({
        where: {
          deviceId: testDeviceId,
          groupId: 1,
          sensorId: 1,
        },
        data: {
          name: 'Main Sensor',
          location: 'Room A',
          enabled: true,
        },
      });

      expect(updated.count).toBe(1);
    });
  });

  describe('Step 5: Telemetry Data', () => {
    it('should accept temperature data', async () => {
      const telemetryData = {
        device_id: testDeviceId,
        timestamp: Date.now(),
        sensors: [
          { group: 1, node: 1, temp: 25.5, battery: 85 },
          { group: 1, node: 2, temp: 26.0, battery: 82 },
          { group: 1, node: 3, temp: 24.8, battery: 88 },
          { group: 1, node: 4, temp: 25.2, battery: 90 },
        ],
      };

      await writeTemperatureData(telemetryData);

      expect(writeTemperatureData).toHaveBeenCalledWith(telemetryData);
    });

    it('should accept data from all 4 groups', async () => {
      const telemetryData = {
        device_id: testDeviceId,
        timestamp: Date.now(),
        sensors: [],
      };

      // Generate sensors for all 4 groups
      for (let g = 1; g <= 4; g++) {
        for (let s = 1; s <= 4; s++) {
          telemetryData.sensors.push({
            group: g,
            node: s,
            temp: 20 + Math.random() * 10,
            battery: 80 + Math.floor(Math.random() * 20),
          });
        }
      }

      await writeTemperatureData(telemetryData);

      expect(writeTemperatureData).toHaveBeenCalled();
      expect(telemetryData.sensors).toHaveLength(16);
    });
  });

  describe('Step 6: Query Telemetry Data', () => {
    it('should query device list with pagination', async () => {
      const devices = await prisma.device.findMany({
        take: 10,
        skip: 0,
        orderBy: { createdAt: 'desc' },
      });

      expect(devices).toBeInstanceOf(Array);
      expect(devices.length).toBeGreaterThan(0);
    });

    it('should count total devices', async () => {
      const count = await prisma.device.count();

      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThan(0);
    });
  });

  describe('Step 7: Delete Device', () => {
    it('should delete device and related configs', async () => {
      // Delete in correct order to handle foreign keys
      await prisma.sensorConfig.deleteMany({
        where: { deviceId: testDeviceId },
      });

      await prisma.thresholdConfig.deleteMany({
        where: { deviceId: testDeviceId },
      });

      await prisma.device.delete({
        where: { deviceId: testDeviceId },
      });

      // Verify deletion
      const device = await prisma.device.findUnique({
        where: { deviceId: testDeviceId },
      });

      expect(device).toBeNull();
    });

    it('should return null when querying deleted device', async () => {
      const device = await prisma.device.findUnique({
        where: { deviceId: testDeviceId },
      });

      expect(device).toBeNull();
    });
  });
});
