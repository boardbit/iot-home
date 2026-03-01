import {
  sensorReadingSchema,
  telemetryDataSchema,
  historyQuerySchema,
  statsQuerySchema,
  validateTelemetry,
} from '@/lib/types/telemetry';

describe('Telemetry Types and Validations', () => {
  describe('sensorReadingSchema', () => {
    it('should validate valid sensor reading', () => {
      const data = {
        group: 1,
        node: 2,
        temp: 25.5,
        battery: 80,
      };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should accept sensor reading without battery', () => {
      const data = {
        group: 1,
        node: 2,
        temp: 25.5,
      };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject group less than 1', () => {
      const data = { group: 0, node: 1, temp: 25 };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject group greater than 4', () => {
      const data = { group: 5, node: 1, temp: 25 };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject node less than 1', () => {
      const data = { group: 1, node: 0, temp: 25 };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject node greater than 4', () => {
      const data = { group: 1, node: 5, temp: 25 };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject temperature below -40', () => {
      const data = { group: 1, node: 1, temp: -41 };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject temperature above 85', () => {
      const data = { group: 1, node: 1, temp: 86 };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject battery below 0', () => {
      const data = { group: 1, node: 1, temp: 25, battery: -1 };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject battery above 100', () => {
      const data = { group: 1, node: 1, temp: 25, battery: 101 };
      const result = sensorReadingSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe('telemetryDataSchema', () => {
    it('should validate valid telemetry data', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: Date.now(),
        sensors: [
          { group: 1, node: 1, temp: 25.5 },
          { group: 1, node: 2, temp: 26.0 },
        ],
      };
      const result = telemetryDataSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject empty sensors array', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: Date.now(),
        sensors: [],
      };
      const result = telemetryDataSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject more than 16 sensors', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: Date.now(),
        sensors: Array(17).fill({ group: 1, node: 1, temp: 25 }),
      };
      const result = telemetryDataSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject missing device_id', () => {
      const data = {
        timestamp: Date.now(),
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = telemetryDataSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject empty device_id', () => {
      const data = {
        device_id: '',
        timestamp: Date.now(),
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = telemetryDataSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject device_id longer than 32 characters', () => {
      const data = {
        device_id: 'A'.repeat(33),
        timestamp: Date.now(),
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = telemetryDataSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject non-integer timestamp', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: 'invalid',
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = telemetryDataSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe('historyQuerySchema', () => {
    it('should validate valid history query', () => {
      const data = {
        start: '-1h',
        end: '2024-01-01T00:00:00Z',
        group: 1,
        aggregation: 'mean',
        interval: '5m',
        limit: 100,
        offset: 0,
      };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should accept minimal query with start only', () => {
      const data = { start: '-1h' };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should accept ISO datetime start', () => {
      const data = { start: '2024-01-01T00:00:00Z' };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should accept relative time strings', () => {
      const validStrings = ['-1s', '-5m', '-1h', '-24h', '-7d'];
      
      validStrings.forEach((start) => {
        const result = historyQuerySchema.safeParse({ start });
        expect(result.success).toBe(true);
      });
    });

    it('should reject invalid time string', () => {
      const data = { start: 'invalid' };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject group less than 1', () => {
      const data = { start: '-1h', group: 0 };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject group greater than 4', () => {
      const data = { start: '-1h', group: 5 };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject invalid aggregation', () => {
      const data = { start: '-1h', aggregation: 'invalid' };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject invalid interval', () => {
      const data = { start: '-1h', interval: '30s' };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject limit greater than 1000', () => {
      const data = { start: '-1h', limit: 1001 };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject negative offset', () => {
      const data = { start: '-1h', offset: -1 };
      const result = historyQuerySchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe('statsQuerySchema', () => {
    it('should validate valid stats query', () => {
      const data = {
        start: '-1h',
        end: '2024-01-01T00:00:00Z',
        group: 1,
      };
      const result = statsQuerySchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should accept query with only start', () => {
      const data = { start: '-1d' };
      const result = statsQuerySchema.safeParse(data);
      expect(result.success).toBe(true);
    });
  });

  describe('validateTelemetry', () => {
    it('should return success for valid telemetry data', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: Date.now(),
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = validateTelemetry(data);
      expect(result.success).toBe(true);
    });

    it('should reject timestamp in the far future', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: Date.now() + 2 * 60 * 60 * 1000, // 2 hours in future
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = validateTelemetry(data);
      expect(result.success).toBe(false);
      expect(result.error).toContain('future');
    });

    it('should reject timestamp too far in the past', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: Date.now() - 8 * 24 * 60 * 60 * 1000, // 8 days ago
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = validateTelemetry(data);
      expect(result.success).toBe(false);
      expect(result.error).toContain('past');
    });

    it('should return error for invalid data format', () => {
      const data = {
        device_id: '',
        timestamp: Date.now(),
        sensors: [],
      };
      const result = validateTelemetry(data);
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should accept timestamp within 1 hour in the future', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: Date.now() + 30 * 60 * 1000, // 30 minutes in future
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = validateTelemetry(data);
      expect(result.success).toBe(true);
    });

    it('should accept timestamp within 7 days in the past', () => {
      const data = {
        device_id: 'DEV001',
        timestamp: Date.now() - 6 * 24 * 60 * 60 * 1000, // 6 days ago
        sensors: [{ group: 1, node: 1, temp: 25 }],
      };
      const result = validateTelemetry(data);
      expect(result.success).toBe(true);
    });
  });
});
