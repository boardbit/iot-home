import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Mock winston
jest.mock('winston', () => ({
  createLogger: jest.fn(() => ({
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
    add: jest.fn(),
  })),
  format: {
    combine: jest.fn((...args) => args),
    timestamp: jest.fn(() => 'timestamp-format'),
    json: jest.fn(() => 'json-format'),
    errors: jest.fn(() => 'errors-format'),
    printf: jest.fn((formatter) => formatter),
  },
  transports: {
    File: jest.fn(),
    Console: jest.fn(),
  },
}));

jest.mock('fs');

describe('Logger', () => {
  const originalEnv = process.env.NODE_ENV;
  const originalLogLevel = process.env.LOG_LEVEL;

  beforeEach(() => {
    jest.clearAllMocks();
    fs.existsSync = jest.fn(() => false);
    fs.mkdirSync = jest.fn();
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    process.env.LOG_LEVEL = originalLogLevel;
    jest.resetModules();
  });

  it('should create log directory if not exists', () => {
    fs.existsSync.mockReturnValue(false);
    
    require('@/lib/utils/logger');

    expect(fs.mkdirSync).toHaveBeenCalledWith(
      expect.stringContaining('logs'),
      { recursive: true }
    );
  });

  it('should skip creating log directory if exists', () => {
    fs.existsSync.mockReturnValue(true);
    
    require('@/lib/utils/logger');

    expect(fs.mkdirSync).not.toHaveBeenCalled();
  });

  it('should create logger with correct configuration in production', () => {
    process.env.NODE_ENV = 'production';
    fs.existsSync.mockReturnValue(true);

    require('@/lib/utils/logger');

    expect(winston.createLogger).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'info',
        defaultMeta: expect.objectContaining({
          service: 'iot-home-backend',
          environment: 'production',
        }),
      })
    );
  });

  it('should create logger with debug level in development', () => {
    process.env.NODE_ENV = 'development';
    fs.existsSync.mockReturnValue(true);

    require('@/lib/utils/logger');

    expect(winston.createLogger).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'debug',
      })
    );
  });

  it('should use custom LOG_LEVEL if provided', () => {
    process.env.LOG_LEVEL = 'warn';
    fs.existsSync.mockReturnValue(true);

    require('@/lib/utils/logger');

    expect(winston.createLogger).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
      })
    );
  });

  it('should add console transport in development', () => {
    process.env.NODE_ENV = 'development';
    fs.existsSync.mockReturnValue(true);

    const { default: logger } = require('@/lib/utils/logger');

    expect(logger.add).toHaveBeenCalled();
    expect(winston.transports.Console).toHaveBeenCalled();
  });

  it('should not add console transport in production', () => {
    process.env.NODE_ENV = 'production';
    fs.existsSync.mockReturnValue(true);

    jest.clearAllMocks();
    const { default: logger } = require('@/lib/utils/logger');

    expect(winston.transports.Console).not.toHaveBeenCalled();
  });

  it('should configure file transports with correct options', () => {
    fs.existsSync.mockReturnValue(true);

    require('@/lib/utils/logger');

    expect(winston.transports.File).toHaveBeenCalledWith(
      expect.objectContaining({
        filename: expect.stringContaining('error.log'),
        level: 'error',
        maxsize: 5242880,
        maxFiles: 5,
      })
    );

    expect(winston.transports.File).toHaveBeenCalledWith(
      expect.objectContaining({
        filename: expect.stringContaining('combined.log'),
        maxsize: 5242880,
        maxFiles: 5,
      })
    );
  });
});
