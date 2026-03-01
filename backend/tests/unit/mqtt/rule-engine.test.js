import { RuleEngine, getRuleEngine } from '@/lib/mqtt/rule-engine';
import { prisma } from '@/lib/db/prisma';
import logger from '@/lib/utils/logger';

// Mock dependencies
jest.mock('@/lib/db/prisma', () => ({
  prisma: {
    thresholdConfig: {
      findMany: jest.fn(),
    },
    alarm: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
  },
}));

jest.mock('@/lib/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

jest.mock('@/lib/mqtt/alarm-notifier', () => ({
  getAlarmNotifier: jest.fn(() => ({
    isConverged: jest.fn().mockResolvedValue(false),
    notify: jest.fn().mockResolvedValue(undefined),
  })),
}));

describe('RuleEngine', () => {
  let ruleEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    
    // Mock threshold config
    prisma.thresholdConfig.findMany.mockResolvedValue([
      {
        deviceId: 'DEV001',
        hysteresis: 5,
        ch3Threshold: 5,
        ch4StartThreshold: 15,
      },
    ]);

    ruleEngine = new RuleEngine();
  });

  afterEach(() => {
    jest.useRealTimers();
    if (ruleEngine) {
      ruleEngine.stop();
    }
  });

  describe('constructor', () => {
    it('should initialize with empty thresholds map', () => {
      expect(ruleEngine.thresholds).toBeInstanceOf(Map);
      expect(ruleEngine.thresholds.size).toBe(0);
    });

    it('should initialize lastSeenMap', () => {
      expect(ruleEngine.lastSeenMap).toBeInstanceOf(Map);
    });

    it('should initialize alarmStateMap', () => {
      expect(ruleEngine.alarmStateMap).toBeInstanceOf(Map);
    });

    it('should set default envTemp to 20', () => {
      expect(ruleEngine.envTemp).toBe(20);
    });

    it('should start offline check interval', () => {
      expect(ruleEngine.offlineCheckInterval).toBeDefined();
    });

    it('should load thresholds from database', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(prisma.thresholdConfig.findMany).toHaveBeenCalled();
    });
  });

  describe('loadThresholds', () => {
    it('should load and store threshold configs', async () => {
      await ruleEngine.loadThresholds();

      expect(ruleEngine.thresholds.get('DEV001')).toEqual({
        relative: 5,
        absolute: 5,
        target: 15,
      });
    });

    it('should log loaded threshold count', async () => {
      await ruleEngine.loadThresholds();

      expect(logger.info).toHaveBeenCalledWith(
        '阈值配置已加载',
        { count: 1 }
      );
    });

    it('should handle database errors gracefully', async () => {
      prisma.thresholdConfig.findMany.mockRejectedValue(new Error('DB Error'));

      await ruleEngine.loadThresholds();

      expect(logger.error).toHaveBeenCalledWith(
        '加载阈值配置失败',
        expect.any(Object)
      );
    });
  });

  describe('evaluate', () => {
    beforeEach(async () => {
      // Setup default threshold
      ruleEngine.thresholds.set('DEV001', {
        relative: 5,
        absolute: 5,
        target: 15,
      });
    });

    it('should update lastSeen timestamp', async () => {
      const beforeTime = Date.now();
      
      await ruleEngine.evaluate('DEV001', {
        sensors: [{ group: 1, node: 1, temp: 25 }],
      });

      const lastSeen = ruleEngine.lastSeenMap.get('DEV001');
      expect(lastSeen).toBeGreaterThanOrEqual(beforeTime);
    });

    it('should trigger absolute low alarm when temp below threshold', async () => {
      await ruleEngine.evaluate('DEV001', {
        sensors: [{ group: 1, node: 1, temp: 3 }],
      });

      expect(prisma.alarm.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deviceId: 'DEV001',
            type: 'absolute_low',
            level: 'critical',
          }),
        })
      );
    });

    it('should trigger relative low alarm when temp below env - threshold', async () => {
      // envTemp = 20, relative threshold = 5, so alert below 15
      await ruleEngine.evaluate('DEV001', {
        sensors: [{ group: 1, node: 1, temp: 10 }],
      });

      expect(prisma.alarm.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deviceId: 'DEV001',
            type: 'relative_low',
            level: 'warning',
          }),
        })
      );
    });

    it('should not trigger alarm when temp is normal', async () => {
      await ruleEngine.evaluate('DEV001', {
        sensors: [{ group: 1, node: 1, temp: 25 }],
      });

      expect(prisma.alarm.create).not.toHaveBeenCalled();
    });

    it('should use min temperature from multiple sensors', async () => {
      await ruleEngine.evaluate('DEV001', {
        sensors: [
          { group: 1, node: 1, temp: 25 },
          { group: 1, node: 2, temp: 3 }, // This triggers alarm
          { group: 1, node: 3, temp: 30 },
        ],
      });

      expect(prisma.alarm.create).toHaveBeenCalled();
    });

    it('should handle missing sensors data gracefully', async () => {
      await ruleEngine.evaluate('DEV001', { sensors: [] });

      expect(prisma.alarm.create).not.toHaveBeenCalled();
    });

    it('should use default thresholds when device not configured', async () => {
      ruleEngine.thresholds.clear();

      await ruleEngine.evaluate('DEV002', {
        sensors: [{ group: 1, node: 1, temp: 3 }],
      });

      expect(prisma.alarm.create).toHaveBeenCalled();
    });

    it('should handle evaluation errors gracefully', async () => {
      prisma.alarm.create.mockRejectedValue(new Error('DB Error'));

      await ruleEngine.evaluate('DEV001', {
        sensors: [{ group: 1, node: 1, temp: 3 }],
      });

      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('triggerAlarm', () => {
    beforeEach(() => {
      ruleEngine.alarmStateMap.clear();
    });

    it('should skip if alarm is converged', async () => {
      const { getAlarmNotifier } = require('@/lib/mqtt/alarm-notifier');
      getAlarmNotifier().isConverged.mockResolvedValue(true);

      await ruleEngine.triggerAlarm('DEV001', 'test_alarm', 'warning', {
        message: 'Test',
      });

      expect(prisma.alarm.create).not.toHaveBeenCalled();
      expect(logger.debug).toHaveBeenCalled();
    });

    it('should skip if alarm already triggered', async () => {
      ruleEngine.alarmStateMap.set('DEV001:test_alarm', 'triggered');

      await ruleEngine.triggerAlarm('DEV001', 'test_alarm', 'warning', {
        message: 'Test',
      });

      expect(prisma.alarm.create).not.toHaveBeenCalled();
    });

    it('should create alarm record and update state', async () => {
      await ruleEngine.triggerAlarm('DEV001', 'test_alarm', 'warning', {
        message: 'Test alarm',
        temp: 10,
        threshold: 15,
      });

      expect(prisma.alarm.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deviceId: 'DEV001',
            type: 'test_alarm',
            level: 'warning',
            message: 'Test alarm',
            tempValue: 10,
            thresholdValue: 15,
            acknowledged: false,
          }),
        })
      );

      expect(ruleEngine.alarmStateMap.get('DEV001:test_alarm')).toBe('triggered');
    });

    it('should send notification after creating alarm', async () => {
      const { getAlarmNotifier } = require('@/lib/mqtt/alarm-notifier');

      await ruleEngine.triggerAlarm('DEV001', 'test_alarm', 'warning', {
        message: 'Test',
      });

      expect(getAlarmNotifier().notify).toHaveBeenCalledWith(
        'DEV001',
        'test_alarm',
        'warning',
        expect.any(Object)
      );
    });

    it('should log triggered alarm', async () => {
      await ruleEngine.triggerAlarm('DEV001', 'test_alarm', 'critical', {
        message: 'Critical alarm',
      });

      expect(logger.warn).toHaveBeenCalledWith(
        '告警已触发',
        expect.objectContaining({
          deviceId: 'DEV001',
          type: 'test_alarm',
          level: 'critical',
        })
      );
    });
  });

  describe('checkDeviceOffline', () => {
    it('should trigger offline alarm for inactive devices', async () => {
      const now = Date.now();
      ruleEngine.lastSeenMap.set('DEV001', now - 120000); // 2 minutes ago

      await ruleEngine.checkDeviceOffline();

      expect(prisma.alarm.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deviceId: 'DEV001',
            type: 'device_offline',
            level: 'emergency',
          }),
        })
      );
    });

    it('should not trigger alarm for recently active devices', async () => {
      ruleEngine.lastSeenMap.set('DEV001', Date.now() - 30000); // 30 seconds ago

      await ruleEngine.checkDeviceOffline();

      expect(prisma.alarm.create).not.toHaveBeenCalled();
    });

    it('should not trigger duplicate offline alarms', async () => {
      const now = Date.now();
      ruleEngine.lastSeenMap.set('DEV001', now - 120000);
      ruleEngine.alarmStateMap.set('DEV001:device_offline', 'triggered');

      await ruleEngine.checkDeviceOffline();

      expect(prisma.alarm.create).not.toHaveBeenCalled();
    });
  });

  describe('clearAlarmState', () => {
    it('should remove alarm from state map', async () => {
      ruleEngine.alarmStateMap.set('DEV001:test_alarm', 'triggered');

      await ruleEngine.clearAlarmState('DEV001', 'test_alarm');

      expect(ruleEngine.alarmStateMap.has('DEV001:test_alarm')).toBe(false);
    });

    it('should update alarm records in database', async () => {
      await ruleEngine.clearAlarmState('DEV001', 'test_alarm');

      expect(prisma.alarm.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            deviceId: 'DEV001',
            type: 'test_alarm',
            resolvedAt: null,
          },
          data: {
            resolvedAt: expect.any(Date),
          },
        })
      );
    });

    it('should handle database errors gracefully', async () => {
      prisma.alarm.updateMany.mockRejectedValue(new Error('DB Error'));

      await ruleEngine.clearAlarmState('DEV001', 'test_alarm');

      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('getThreshold', () => {
    it('should return threshold for device', () => {
      const threshold = { relative: 5, absolute: 5, target: 15 };
      ruleEngine.thresholds.set('DEV001', threshold);

      expect(ruleEngine.getThreshold('DEV001')).toEqual(threshold);
    });

    it('should return undefined for unknown device', () => {
      expect(ruleEngine.getThreshold('UNKNOWN')).toBeUndefined();
    });
  });

  describe('updateThreshold', () => {
    it('should update threshold for device', async () => {
      const newConfig = { relative: 3, absolute: 3, target: 18 };
      
      await ruleEngine.updateThreshold('DEV001', newConfig);

      expect(ruleEngine.thresholds.get('DEV001')).toEqual(newConfig);
      expect(logger.info).toHaveBeenCalledWith(
        '阈值配置已更新',
        { deviceId: 'DEV001', config: newConfig }
      );
    });
  });

  describe('stop', () => {
    it('should clear offline check interval', () => {
      ruleEngine.stop();

      expect(ruleEngine.offlineCheckInterval).toBeNull();
      expect(logger.info).toHaveBeenCalledWith('设备离线检查已停止');
    });

    it('should not throw if called twice', () => {
      ruleEngine.stop();
      expect(() => ruleEngine.stop()).not.toThrow();
    });
  });

  describe('getRuleEngine singleton', () => {
    it('should return same instance on multiple calls', () => {
      const instance1 = getRuleEngine();
      const instance2 = getRuleEngine();

      expect(instance1).toBe(instance2);
    });

    it('should create new instance if none exists', () => {
      const instance = getRuleEngine();
      expect(instance).toBeInstanceOf(RuleEngine);
    });
  });
});
