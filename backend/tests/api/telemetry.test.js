import { POST as postTelemetry } from '@/app/api/v1/telemetry/route';
import { GET as getHistory } from '@/app/api/v1/devices/[id]/history/route';
import { GET as getStats } from '@/app/api/v1/devices/[id]/stats/route';
import { GET as getTemperatures } from '@/app/api/v1/devices/[id]/temperatures/route';
import { writeTemperatureData, queryTemperatureHistory, queryTemperatureStats, queryLatestTemperature } from '@/lib/db/influxdb';
import { validateTelemetry } from '@/lib/types/telemetry';
import { prisma } from '@/lib/db/prisma';

// Mock dependencies
jest.mock('@/lib/db/influxdb', () => ({
  writeTemperatureData: jest.fn(),
  queryTemperatureHistory: jest.fn(),
  queryTemperatureStats: jest.fn(),
  queryLatestTemperature: jest.fn(),
}));

jest.mock('@/lib/db/prisma', () => ({
  prisma: {
    device: {
      findUnique: jest.fn(),
    },
  },
}));

jest.mock('@/lib/types/telemetry', () => ({
  validateTelemetry: jest.fn(),
  historyQuerySchema: {
    safeParse: jest.fn(),
  },
  statsQuerySchema: {
    safeParse: jest.fn(),
  },
}));

describe('Telemetry API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/telemetry', () => {
    it('should accept valid telemetry data', async () => {
      const telemetryData = {
        device_id: 'DEV001',
        timestamp: Date.now(),
        sensors: [{ group: 1, node: 1, temp: 25.5 }],
      };

      validateTelemetry.mockReturnValue({ success: true });
      writeTemperatureData.mockResolvedValue(undefined);

      const request = new Request('http://localhost/api/v1/telemetry', {
        method: 'POST',
        body: JSON.stringify(telemetryData),
      });

      const response = await postTelemetry(request);
      const data = await response.json();

      expect(data.code).toBe(200);
      expect(writeTemperatureData).toHaveBeenCalledWith(telemetryData);
    });

    it('should return 400 for invalid telemetry data', async () => {
      validateTelemetry.mockReturnValue({ 
        success: false, 
        error: 'Invalid timestamp' 
      });

      const request = new Request('http://localhost/api/v1/telemetry', {
        method: 'POST',
        body: JSON.stringify({}),
      });

      const response = await postTelemetry(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.code).toBe(400);
      expect(data.message).toContain('Invalid');
    });

    it('should return 500 when database write fails', async () => {
      validateTelemetry.mockReturnValue({ success: true });
      writeTemperatureData.mockRejectedValue(new Error('DB Error'));

      const request = new Request('http://localhost/api/v1/telemetry', {
        method: 'POST',
        body: JSON.stringify({
          device_id: 'DEV001',
          timestamp: Date.now(),
          sensors: [{ group: 1, node: 1, temp: 25.5 }],
        }),
      });

      const response = await postTelemetry(request);
      expect(response.status).toBe(500);
    });
  });

  describe('GET /api/v1/devices/:id/history', () => {
    it('should return temperature history', async () => {
      const mockHistory = [
        { _time: '2024-01-01T00:00:00Z', _value: 25.5, group: 1, sensor_id: 1 },
        { _time: '2024-01-01T00:05:00Z', _value: 26.0, group: 1, sensor_id: 1 },
      ];

      prisma.device.findUnique.mockResolvedValue({ deviceId: 'DEV001' });
      
      const { historyQuerySchema } = require('@/lib/types/telemetry');
      historyQuerySchema.safeParse = jest.fn().mockReturnValue({
        success: true,
        data: { start: '-1h', limit: 100 },
      });

      queryTemperatureHistory.mockResolvedValue(mockHistory);

      const request = new Request('http://localhost/api/v1/devices/DEV001/history?start=-1h');
      const params = { id: 'DEV001' };

      const response = await getHistory(request, { params });
      const data = await response.json();

      expect(data.code).toBe(200);
      expect(data.data).toEqual(mockHistory);
    });

    it('should return 404 for non-existent device', async () => {
      prisma.device.findUnique.mockResolvedValue(null);

      const request = new Request('http://localhost/api/v1/devices/UNKNOWN/history?start=-1h');
      const params = { id: 'UNKNOWN' };

      const response = await getHistory(request, { params });
      expect(response.status).toBe(404);
    });

    it('should return 400 for invalid query parameters', async () => {
      prisma.device.findUnique.mockResolvedValue({ deviceId: 'DEV001' });
      
      const { historyQuerySchema } = require('@/lib/types/telemetry');
      historyQuerySchema.safeParse = jest.fn().mockReturnValue({
        success: false,
        error: { errors: [{ message: 'Invalid start' }] },
      });

      const request = new Request('http://localhost/api/v1/devices/DEV001/history?start=invalid');
      const params = { id: 'DEV001' };

      const response = await getHistory(request, { params });
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/v1/devices/:id/stats', () => {
    it('should return temperature statistics', async () => {
      const mockStats = {
        min: 20.5,
        max: 30.2,
        mean: 25.1,
        count: 100,
      };

      prisma.device.findUnique.mockResolvedValue({ deviceId: 'DEV001' });
      
      const { statsQuerySchema } = require('@/lib/types/telemetry');
      statsQuerySchema.safeParse = jest.fn().mockReturnValue({
        success: true,
        data: { start: '-1h' },
      });

      queryTemperatureStats.mockResolvedValue(mockStats);

      const request = new Request('http://localhost/api/v1/devices/DEV001/stats?start=-1h');
      const params = { id: 'DEV001' };

      const response = await getStats(request, { params });
      const data = await response.json();

      expect(data.code).toBe(200);
      expect(data.data).toEqual(mockStats);
    });

    it('should return 404 for non-existent device', async () => {
      prisma.device.findUnique.mockResolvedValue(null);

      const request = new Request('http://localhost/api/v1/devices/UNKNOWN/stats?start=-1h');
      const params = { id: 'UNKNOWN' };

      const response = await getStats(request, { params });
      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/v1/devices/:id/temperatures', () => {
    it('should return latest temperatures', async () => {
      const mockTemperatures = [
        { _time: '2024-01-01T00:00:00Z', _value: 25.5, group_id: 1, sensor_id: 1 },
        { _time: '2024-01-01T00:00:00Z', _value: 26.0, group_id: 1, sensor_id: 2 },
      ];

      prisma.device.findUnique.mockResolvedValue({ deviceId: 'DEV001' });
      queryLatestTemperature.mockResolvedValue(mockTemperatures);

      const request = new Request('http://localhost/api/v1/devices/DEV001/temperatures');
      const params = { id: 'DEV001' };

      const response = await getTemperatures(request, { params });
      const data = await response.json();

      expect(data.code).toBe(200);
      expect(data.data).toEqual(mockTemperatures);
    });

    it('should filter by group when specified', async () => {
      prisma.device.findUnique.mockResolvedValue({ deviceId: 'DEV001' });
      queryLatestTemperature.mockResolvedValue([]);

      const request = new Request('http://localhost/api/v1/devices/DEV001/temperatures?group=1');
      const params = { id: 'DEV001' };

      await getTemperatures(request, { params });

      expect(queryLatestTemperature).toHaveBeenCalledWith('DEV001', 1);
    });

    it('should return 404 for non-existent device', async () => {
      prisma.device.findUnique.mockResolvedValue(null);

      const request = new Request('http://localhost/api/v1/devices/UNKNOWN/temperatures');
      const params = { id: 'UNKNOWN' };

      const response = await getTemperatures(request, { params });
      expect(response.status).toBe(404);
    });
  });
});
