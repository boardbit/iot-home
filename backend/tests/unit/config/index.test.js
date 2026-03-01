import {
  serverConfig,
  databaseConfig,
  influxConfig,
  mqttConfig,
  corsConfig,
  validateConfig,
  config,
} from '@/lib/config/index';

describe('Config Module', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('serverConfig', () => {
    it('should use default port when PORT not set', () => {
      delete process.env.PORT;
      jest.resetModules();
      const { serverConfig: sc } = require('@/lib/config/index');
      expect(sc.port).toBe(3000);
    });

    it('should use PORT from environment', () => {
      process.env.PORT = '4000';
      jest.resetModules();
      const { serverConfig: sc } = require('@/lib/config/index');
      expect(sc.port).toBe(4000);
    });

    it('should default to development environment', () => {
      delete process.env.NODE_ENV;
      jest.resetModules();
      const { serverConfig: sc } = require('@/lib/config/index');
      expect(sc.nodeEnv).toBe('development');
    });

    it('should use NODE_ENV from environment', () => {
      process.env.NODE_ENV = 'production';
      jest.resetModules();
      const { serverConfig: sc } = require('@/lib/config/index');
      expect(sc.nodeEnv).toBe('production');
    });

    it('should default to debug log level in development', () => {
      process.env.NODE_ENV = 'development';
      delete process.env.LOG_LEVEL;
      jest.resetModules();
      const { serverConfig: sc } = require('@/lib/config/index');
      expect(sc.logLevel).toBe('debug');
    });

    it('should default to info log level in production', () => {
      process.env.NODE_ENV = 'production';
      delete process.env.LOG_LEVEL;
      jest.resetModules();
      const { serverConfig: sc } = require('@/lib/config/index');
      expect(sc.logLevel).toBe('info');
    });
  });

  describe('databaseConfig', () => {
    it('should use DATABASE_URL from environment', () => {
      process.env.DATABASE_URL = 'mysql://localhost:3306/test';
      jest.resetModules();
      const { databaseConfig: dc } = require('@/lib/config/index');
      expect(dc.url).toBe('mysql://localhost:3306/test');
    });

    it('should default to empty string when DATABASE_URL not set', () => {
      delete process.env.DATABASE_URL;
      jest.resetModules();
      const { databaseConfig: dc } = require('@/lib/config/index');
      expect(dc.url).toBe('');
    });
  });

  describe('influxConfig', () => {
    it('should use INFLUX_URL from environment', () => {
      process.env.INFLUX_URL = 'http://influx:8086';
      jest.resetModules();
      const { influxConfig: ic } = require('@/lib/config/index');
      expect(ic.url).toBe('http://influx:8086');
    });

    it('should default to localhost InfluxDB', () => {
      delete process.env.INFLUX_URL;
      jest.resetModules();
      const { influxConfig: ic } = require('@/lib/config/index');
      expect(ic.url).toBe('http://localhost:8086');
    });

    it('should use INFLUX_TOKEN from environment', () => {
      process.env.INFLUX_TOKEN = 'my-token';
      jest.resetModules();
      const { influxConfig: ic } = require('@/lib/config/index');
      expect(ic.token).toBe('my-token');
    });

    it('should use INFLUX_ORG from environment', () => {
      process.env.INFLUX_ORG = 'my-org';
      jest.resetModules();
      const { influxConfig: ic } = require('@/lib/config/index');
      expect(ic.org).toBe('my-org');
    });

    it('should default org to iot-home', () => {
      delete process.env.INFLUX_ORG;
      jest.resetModules();
      const { influxConfig: ic } = require('@/lib/config/index');
      expect(ic.org).toBe('iot-home');
    });

    it('should use INFLUX_BUCKET from environment', () => {
      process.env.INFLUX_BUCKET = 'my-bucket';
      jest.resetModules();
      const { influxConfig: ic } = require('@/lib/config/index');
      expect(ic.bucket).toBe('my-bucket');
    });

    it('should default bucket to temperature_data', () => {
      delete process.env.INFLUX_BUCKET;
      jest.resetModules();
      const { influxConfig: ic } = require('@/lib/config/index');
      expect(ic.bucket).toBe('temperature_data');
    });
  });

  describe('mqttConfig', () => {
    it('should use MQTT_BROKER_URL from environment', () => {
      process.env.MQTT_BROKER_URL = 'mqtt://mqtt:1883';
      jest.resetModules();
      const { mqttConfig: mc } = require('@/lib/config/index');
      expect(mc.brokerUrl).toBe('mqtt://mqtt:1883');
    });

    it('should default to localhost MQTT broker', () => {
      delete process.env.MQTT_BROKER_URL;
      jest.resetModules();
      const { mqttConfig: mc } = require('@/lib/config/index');
      expect(mc.brokerUrl).toBe('mqtt://localhost:1883');
    });

    it('should use MQTT_CLIENT_ID from environment', () => {
      process.env.MQTT_CLIENT_ID = 'custom-client';
      jest.resetModules();
      const { mqttConfig: mc } = require('@/lib/config/index');
      expect(mc.clientId).toBe('custom-client');
    });

    it('should use MQTT_USERNAME and MQTT_PASSWORD from environment', () => {
      process.env.MQTT_USERNAME = 'admin';
      process.env.MQTT_PASSWORD = 'secret';
      jest.resetModules();
      const { mqttConfig: mc } = require('@/lib/config/index');
      expect(mc.username).toBe('admin');
      expect(mc.password).toBe('secret');
    });
  });

  describe('corsConfig', () => {
    it('should parse CORS_ORIGINS from environment', () => {
      process.env.CORS_ORIGINS = 'http://app1.com,http://app2.com';
      jest.resetModules();
      const { corsConfig: cc } = require('@/lib/config/index');
      expect(cc.origins).toEqual(['http://app1.com', 'http://app2.com']);
    });

    it('should use default origins when CORS_ORIGINS not set', () => {
      delete process.env.CORS_ORIGINS;
      jest.resetModules();
      const { corsConfig: cc } = require('@/lib/config/index');
      expect(cc.origins).toEqual([
        'http://localhost:3000',
        'http://localhost:3001',
      ]);
    });
  });

  describe('validateConfig', () => {
    let consoleSpy;

    beforeEach(() => {
      consoleSpy = {
        warn: jest.spyOn(console, 'warn').mockImplementation(),
        log: jest.spyOn(console, 'log').mockImplementation(),
      };
    });

    afterEach(() => {
      consoleSpy.warn.mockRestore();
      consoleSpy.log.mockRestore();
    });

    it('should log success when no required vars missing', () => {
      jest.resetModules();
      const { validateConfig: vc } = require('@/lib/config/index');
      vc();
      expect(consoleSpy.log).toHaveBeenCalledWith(
        expect.stringContaining('All required environment variables are set')
      );
    });
  });

  describe('config export', () => {
    it('should export all config objects', () => {
      expect(config).toHaveProperty('server');
      expect(config).toHaveProperty('database');
      expect(config).toHaveProperty('influx');
      expect(config).toHaveProperty('mqtt');
      expect(config).toHaveProperty('cors');
    });
  });
});
