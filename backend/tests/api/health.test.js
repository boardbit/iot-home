import { GET as getHealth } from '@/app/api/v1/health/route';
import { GET as getMqttHealth } from '@/app/api/v1/health/mqtt/route';
import { checkPrismaHealth } from '@/lib/db/prisma';
import { checkInfluxDBHealth } from '@/lib/db/influxdb';
import { getMQTTService } from '@/lib/mqtt/service';

// Mock dependencies
jest.mock('@/lib/db/prisma', () => ({
  checkPrismaHealth: jest.fn(),
}));

jest.mock('@/lib/db/influxdb', () => ({
  checkInfluxDBHealth: jest.fn(),
}));

jest.mock('@/lib/mqtt/service', () => ({
  getMQTTService: jest.fn(),
}));

describe('Health API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/health', () => {
    it('should return healthy status when all services are up', async () => {
      checkPrismaHealth.mockResolvedValue(true);
      checkInfluxDBHealth.mockResolvedValue(true);

      const response = await getHealth();
      const data = await response.json();

      expect(data.code).toBe(200);
      expect(data.data.status).toBe('healthy');
      expect(data.data.services.database).toBe(true);
      expect(data.data.services.influxdb).toBe(true);
    });

    it('should return degraded status when database is down', async () => {
      checkPrismaHealth.mockResolvedValue(false);
      checkInfluxDBHealth.mockResolvedValue(true);

      const response = await getHealth();
      const data = await response.json();

      expect(data.code).toBe(200);
      expect(data.data.status).toBe('degraded');
      expect(data.data.services.database).toBe(false);
    });

    it('should return degraded status when influxdb is down', async () => {
      checkPrismaHealth.mockResolvedValue(true);
      checkInfluxDBHealth.mockResolvedValue(false);

      const response = await getHealth();
      const data = await response.json();

      expect(data.data.status).toBe('degraded');
      expect(data.data.services.influxdb).toBe(false);
    });

    it('should include timestamp in response', async () => {
      checkPrismaHealth.mockResolvedValue(true);
      checkInfluxDBHealth.mockResolvedValue(true);

      const response = await getHealth();
      const data = await response.json();

      expect(data.timestamp).toBeDefined();
      expect(typeof data.timestamp).toBe('number');
    });

    it('should include uptime in response', async () => {
      checkPrismaHealth.mockResolvedValue(true);
      checkInfluxDBHealth.mockResolvedValue(true);

      const response = await getHealth();
      const data = await response.json();

      expect(data.data.uptime).toBeDefined();
      expect(typeof data.data.uptime).toBe('number');
    });
  });

  describe('GET /api/v1/health/mqtt', () => {
    it('should return connected status when MQTT is connected', async () => {
      getMQTTService.mockReturnValue({
        isConnected: jest.fn().mockReturnValue(true),
      });

      const response = await getMqttHealth();
      const data = await response.json();

      expect(data.code).toBe(200);
      expect(data.data.connected).toBe(true);
    });

    it('should return disconnected status when MQTT is not connected', async () => {
      getMQTTService.mockReturnValue({
        isConnected: jest.fn().mockReturnValue(false),
      });

      const response = await getMqttHealth();
      const data = await response.json();

      expect(data.data.connected).toBe(false);
    });

    it('should return disconnected status when MQTT service is not initialized', async () => {
      getMQTTService.mockReturnValue(null);

      const response = await getMqttHealth();
      const data = await response.json();

      expect(data.data.connected).toBe(false);
    });

    it('should include clientId in response', async () => {
      getMQTTService.mockReturnValue({
        isConnected: jest.fn().mockReturnValue(true),
        getClientId: jest.fn().mockReturnValue('mqtt-client-001'),
      });

      const response = await getMqttHealth();
      const data = await response.json();

      expect(data.data.clientId).toBe('mqtt-client-001');
    });
  });
});
