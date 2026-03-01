import { PrismaClient } from '@prisma/client';
import { prisma, checkPrismaHealth } from '@/lib/db/prisma';
import logger from '@/lib/utils/logger';

// Mock PrismaClient
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    $queryRaw: jest.fn(),
    $disconnect: jest.fn(),
  })),
}));

jest.mock('@/lib/utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
}));

describe('Prisma Client', () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    process.env.NODE_ENV = originalEnv;
  });

  describe('PrismaClient initialization', () => {
    it('should create PrismaClient with development log config', () => {
      process.env.NODE_ENV = 'development';
      jest.resetModules();
      
      require('@/lib/db/prisma');

      expect(PrismaClient).toHaveBeenCalledWith({
        log: ['query', 'error', 'warn'],
      });
    });

    it('should create PrismaClient with production log config', () => {
      process.env.NODE_ENV = 'production';
      jest.resetModules();
      
      require('@/lib/db/prisma');

      expect(PrismaClient).toHaveBeenCalledWith({
        log: ['error'],
      });
    });
  });

  describe('checkPrismaHealth', () => {
    it('should return true when database is healthy', async () => {
      const mockPrisma = {
        $queryRaw: jest.fn().mockResolvedValue([{ result: 1 }]),
      };
      
      jest.resetModules();
      global.prisma = mockPrisma;
      
      const { checkPrismaHealth: healthCheck } = require('@/lib/db/prisma');
      const result = await healthCheck();

      expect(mockPrisma.$queryRaw).toHaveBeenCalledWith(expect.anything());
      expect(result).toBe(true);
    });

    it('should return false when database query fails', async () => {
      const mockPrisma = {
        $queryRaw: jest.fn().mockRejectedValue(new Error('Connection failed')),
      };
      
      jest.resetModules();
      global.prisma = mockPrisma;
      
      const { checkPrismaHealth: healthCheck } = require('@/lib/db/prisma');
      const result = await healthCheck();

      expect(result).toBe(false);
    });

    it('should log error when health check fails', async () => {
      const mockError = new Error('Connection failed');
      const mockPrisma = {
        $queryRaw: jest.fn().mockRejectedValue(mockError),
      };
      
      jest.resetModules();
      global.prisma = mockPrisma;
      
      const { checkPrismaHealth: healthCheck, prisma: p } = require('@/lib/db/prisma');
      await healthCheck();

      expect(logger.error).toHaveBeenCalledWith(
        'Prisma 健康检查失败',
        { error: mockError }
      );
    });
  });

  describe('beforeExit handler', () => {
    it('should disconnect prisma on process beforeExit', async () => {
      const mockDisconnect = jest.fn().mockResolvedValue(undefined);
      const mockPrisma = {
        $disconnect: mockDisconnect,
      };
      
      jest.resetModules();
      global.prisma = mockPrisma;
      
      require('@/lib/db/prisma');

      // Get the beforeExit handler
      const beforeExitHandler = process.listeners('beforeExit').pop();
      
      if (beforeExitHandler) {
        await beforeExitHandler();
        expect(mockDisconnect).toHaveBeenCalled();
        expect(logger.info).toHaveBeenCalledWith('Prisma Client 已断开连接');
      }
    });
  });
});
