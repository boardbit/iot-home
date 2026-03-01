import {
  deviceIdSchema,
  createDeviceSchema,
  updateDeviceSchema,
  sensorConfigSchema,
  updateConfigSchema,
} from '@/lib/validations/device';

describe('Device Validations', () => {
  describe('deviceIdSchema', () => {
    it('should validate valid device ID', () => {
      const result = deviceIdSchema.safeParse('DEV001');
      expect(result.success).toBe(true);
    });

    it('should validate device ID with hyphen and underscore', () => {
      const result = deviceIdSchema.safeParse('DEV-001_test');
      expect(result.success).toBe(true);
    });

    it('should reject empty device ID', () => {
      const result = deviceIdSchema.safeParse('');
      expect(result.success).toBe(false);
    });

    it('should reject device ID with special characters', () => {
      const result = deviceIdSchema.safeParse('DEV@001');
      expect(result.success).toBe(false);
    });

    it('should reject device ID longer than 32 characters', () => {
      const result = deviceIdSchema.safeParse('A'.repeat(33));
      expect(result.success).toBe(false);
    });

    it('should accept device ID with exactly 32 characters', () => {
      const result = deviceIdSchema.safeParse('A'.repeat(32));
      expect(result.success).toBe(true);
    });
  });

  describe('createDeviceSchema', () => {
    it('should validate valid device creation data', () => {
      const data = {
        deviceId: 'DEV001',
        name: 'Test Device',
        location: 'Room A',
        firmwareVersion: '1.0.0',
      };
      const result = createDeviceSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject missing deviceId', () => {
      const data = {
        name: 'Test Device',
      };
      const result = createDeviceSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject missing name', () => {
      const data = {
        deviceId: 'DEV001',
      };
      const result = createDeviceSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should accept minimal valid data', () => {
      const data = {
        deviceId: 'DEV001',
        name: 'Test Device',
      };
      const result = createDeviceSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject name longer than 100 characters', () => {
      const data = {
        deviceId: 'DEV001',
        name: 'A'.repeat(101),
      };
      const result = createDeviceSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject location longer than 200 characters', () => {
      const data = {
        deviceId: 'DEV001',
        name: 'Test Device',
        location: 'A'.repeat(201),
      };
      const result = createDeviceSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe('updateDeviceSchema', () => {
    it('should validate partial update data', () => {
      const data = {
        name: 'Updated Name',
      };
      const result = updateDeviceSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should accept empty object', () => {
      const result = updateDeviceSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should accept valid status values', () => {
      const validStatuses = ['ONLINE', 'OFFLINE', 'ERROR', 'MAINTENANCE'];
      
      validStatuses.forEach((status) => {
        const result = updateDeviceSchema.safeParse({ status });
        expect(result.success).toBe(true);
      });
    });

    it('should reject invalid status value', () => {
      const result = updateDeviceSchema.safeParse({ status: 'INVALID' });
      expect(result.success).toBe(false);
    });
  });

  describe('sensorConfigSchema', () => {
    it('should validate valid sensor config', () => {
      const data = {
        groupId: 1,
        sensorId: 2,
        name: 'Temperature Sensor',
        location: 'Room B',
        enabled: true,
      };
      const result = sensorConfigSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject groupId less than 1', () => {
      const data = { groupId: 0, sensorId: 1 };
      const result = sensorConfigSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject groupId greater than 4', () => {
      const data = { groupId: 5, sensorId: 1 };
      const result = sensorConfigSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject sensorId less than 1', () => {
      const data = { groupId: 1, sensorId: 0 };
      const result = sensorConfigSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject sensorId greater than 4', () => {
      const data = { groupId: 1, sensorId: 5 };
      const result = sensorConfigSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should accept minimal config', () => {
      const data = { groupId: 1, sensorId: 1 };
      const result = sensorConfigSchema.safeParse(data);
      expect(result.success).toBe(true);
    });
  });

  describe('updateConfigSchema', () => {
    it('should validate valid threshold config', () => {
      const data = {
        ch3Threshold: 25,
        ch4StartThreshold: 20,
        ch4StopThreshold: 30,
        ch5Trigger35: true,
        ch5Duration: 60,
      };
      const result = updateConfigSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should accept empty object', () => {
      const result = updateConfigSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should reject ch3Threshold below -40', () => {
      const result = updateConfigSchema.safeParse({ ch3Threshold: -41 });
      expect(result.success).toBe(false);
    });

    it('should reject ch3Threshold above 85', () => {
      const result = updateConfigSchema.safeParse({ ch3Threshold: 86 });
      expect(result.success).toBe(false);
    });

    it('should accept boundary values', () => {
      const result = updateConfigSchema.safeParse({
        ch3Threshold: -40,
        ch4StartThreshold: 85,
      });
      expect(result.success).toBe(true);
    });

    it('should reject ch5Duration greater than 600', () => {
      const result = updateConfigSchema.safeParse({ ch5Duration: 601 });
      expect(result.success).toBe(false);
    });

    it('should reject hysteresis greater than 10', () => {
      const result = updateConfigSchema.safeParse({ hysteresis: 11 });
      expect(result.success).toBe(false);
    });

    it('should validate sensors array', () => {
      const data = {
        sensors: [
          { groupId: 1, sensorId: 1, name: 'Sensor 1', enabled: true },
          { groupId: 1, sensorId: 2, name: 'Sensor 2', enabled: false },
        ],
      };
      const result = updateConfigSchema.safeParse(data);
      expect(result.success).toBe(true);
    });
  });
});
